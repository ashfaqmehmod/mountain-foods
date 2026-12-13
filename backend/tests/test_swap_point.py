import json
import os
from datetime import datetime
from typing import Any
from uuid import uuid4

from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlmodel import Session

from my_store_api.config import BACKEND_DIR
from my_store_api.database import engine
from my_store_api.main import app
from my_store_api.models import ExchangeRequest, Product, Shop, User, utc_now
from my_store_api.services import ai_service, email_service

load_dotenv(BACKEND_DIR / ".env")
client = TestClient(app)


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _signup_member(prefix: str = "swap") -> tuple[str, int]:
    resp = client.post(
        "/auth/signup",
        json={
            "name": f"{prefix.title()} Trader",
            "email": f"{prefix}_{uuid4().hex[:8]}@swappoint.pk",
            "password": uuid4().hex,
        },
    )
    assert resp.status_code == 201
    return str(resp.json()["access_token"]), int(resp.json()["user"]["id"])


def _login_admin() -> str:
    resp = client.post(
        "/auth/login",
        json={
            "email": "admin@store.com",
            "password": os.environ["SEED_ADMIN_PASSWORD"],
        },
    )
    assert resp.status_code == 200
    return str(resp.json()["access_token"])


def _cleanup(
    *,
    exchange_ids: list[int] | None = None,
    product_ids: list[int] | None = None,
    shop_ids: list[int] | None = None,
    user_ids: list[int] | None = None,
) -> None:
    now: datetime = utc_now()
    with Session(engine) as session:
        for cls, ids in (
            (ExchangeRequest, exchange_ids or []),
            (Product, product_ids or []),
            (Shop, shop_ids or []),
            (User, user_ids or []),
        ):
            for row_id in ids:
                row = session.get(cls, row_id)
                if row is not None:
                    row.deleted_at = now
                    session.add(row)
        session.commit()


def _create_shop(token: str, name: str) -> tuple[int, str]:
    resp = client.post(
        "/shops/me",
        headers=_auth(token),
        json={"name": name, "city_id": 1, "bio": "Verified P2P trader"},
    )
    assert resp.status_code == 201
    return int(resp.json()["shop_id"]), str(resp.json()["slug"])


def _first_category_id() -> int:
    cats = client.get("/categories").json()
    return int(cats[0]["category_id"])


def _create_draft(token: str, cat_id: int, title: str, want: str) -> int:
    resp = client.post(
        "/listings",
        headers=_auth(token),
        json={
            "name": title,
            "category_id": cat_id,
            "description": f"{title} ready to swap.",
            "condition": "like_new",
            "estimated_value_pkr": "12000.00",
            "desired_exchange": want,
        },
    )
    assert resp.status_code == 201
    return int(resp.json()["product_id"])


def _upload_sample_jpeg(token: str, product_id: int) -> None:
    sample_jpeg = b"\xff\xd8\xff\xe0" + b"\x00" * 64
    resp = client.post(
        f"/listings/{product_id}/images",
        headers=_auth(token),
        files={"file": ("item.jpg", sample_jpeg, "image/jpeg")},
    )
    assert resp.status_code == 200
    saved_rel = str(resp.json()["image_url"]).lstrip("/")
    uploaded = BACKEND_DIR / saved_rel
    assert uploaded.is_file()
    uploaded.unlink(missing_ok=True)


def test_profile_shop_slug_conflict_and_upload_guards() -> None:
    tok1, uid1 = _signup_member("u1")
    tok2, uid2 = _signup_member("u2")
    shop_ids: list[int] = []
    prod_ids: list[int] = []
    try:
        sid1, slug1 = _create_shop(tok1, f"Alpha Shop {uuid4().hex[:6]}")
        shop_ids.append(sid1)
        dup = client.post(
            "/shops/me",
            headers=_auth(tok2),
            json={"name": "Another Name", "slug": slug1},
        )
        assert dup.status_code == 409

        pid = _create_draft(tok1, _first_category_id(), "Camera Bag", "Tripod")
        prod_ids.append(pid)
        bad_mime = client.post(
            f"/listings/{pid}/images",
            headers=_auth(tok1),
            files={"file": ("bad.txt", b"hello", "text/plain")},
        )
        assert bad_mime.status_code == 400
        too_big = client.post(
            f"/listings/{pid}/images",
            headers=_auth(tok1),
            files={
                "file": (
                    "huge.jpg",
                    b"\xff\xd8\xff" + b"x" * (5 * 1024 * 1024 + 5),
                    "image/jpeg",
                )
            },
        )
        assert too_big.status_code == 413
    finally:
        _cleanup(product_ids=prod_ids, shop_ids=shop_ids, user_ids=[uid1, uid2])


def test_ai_analysis_human_approval_gate_and_fallback(
    monkeypatch: Any,
) -> None:
    tok, uid = _signup_member("ai")
    shop_ids: list[int] = []
    prod_ids: list[int] = []
    cat_id = _first_category_id()
    cat_name = str(client.get("/categories").json()[0]["name"])
    try:
        sid, _ = _create_shop(tok, f"AI Shop {uuid4().hex[:6]}")
        shop_ids.append(sid)
        pid = _create_draft(tok, cat_id, "Draft Keyboard", "Wireless Mouse")
        prod_ids.append(pid)
        _upload_sample_jpeg(tok, pid)

        monkeypatch.setattr(ai_service.get_settings(), "openai_api_key", "sk-test")

        def _fake_vision(**_kwargs: Any) -> str:
            return json.dumps(
                {
                    "suggested_title": "Keychron K2 Mechanical Keyboard",
                    "suggested_category": cat_name,
                    "suggested_description": "Compact wireless mechanical keyboard.",
                    "suggested_condition": "like_new",
                    "estimated_value_min_pkr": 11000,
                    "estimated_value_max_pkr": 14000,
                    "tags": ["keyboard", "mechanical"],
                    "confidence": 0.91,
                    "safety_flag": False,
                    "safety_reason": None,
                }
            )

        monkeypatch.setattr(ai_service, "_call_openai_vision", _fake_vision)
        ai_res = client.post(f"/listings/{pid}/ai-analyze", headers=_auth(tok))
        assert ai_res.status_code == 200
        assert ai_res.json()["human_decision"] == "pending"
        # WHY check 404 before publish: AI never publishes listings autonomously.
        assert client.get(f"/listings/{pid}").status_code == 404

        pub = client.post(
            f"/listings/{pid}/publish",
            headers=_auth(tok),
            json={
                "name": "Keychron K2 Keyboard (Edited)",
                "category_id": cat_id,
                "description": "Reviewed and approved by owner for swap.",
                "condition": "like_new",
                "estimated_value_pkr": "12500.00",
                "desired_exchange": "Wireless Mouse",
            },
        )
        assert pub.status_code == 200
        assert pub.json()["listing_status"] == "active"
        assert pub.json()["latest_ai_analysis"]["human_decision"] == "edited"
    finally:
        _cleanup(product_ids=prod_ids, shop_ids=shop_ids, user_ids=[uid])


def _publish_approved(token: str, cat_id: int, title: str, want: str) -> int:
    pid = _create_draft(token, cat_id, title, want)
    resp = client.post(
        f"/listings/{pid}/publish",
        headers=_auth(token),
        json={
            "name": title,
            "category_id": cat_id,
            "description": f"{title} verified for exchange.",
            "condition": "good",
            "estimated_value_pkr": "12000.00",
            "desired_exchange": want,
        },
    )
    assert resp.status_code == 200
    return pid


def test_full_end_to_end_exchange_workflow_with_email_and_reviews(
    monkeypatch: Any,
) -> None:
    tok_a, uid_a = _signup_member("alice")
    tok_b, uid_b = _signup_member("bilal")
    tok_c, uid_c = _signup_member("outsider")
    shop_ids: list[int] = []
    prod_ids: list[int] = []
    ex_ids: list[int] = []
    cat_id = _first_category_id()
    sent_emails: list[str] = []

    monkeypatch.setattr(email_service.get_settings(), "resend_api_key", "re_test")

    def _fake_resend(payload: dict[str, Any]) -> dict[str, str]:
        sent_emails.append(str(payload["subject"]))
        return {"id": f"email_{uuid4().hex[:6]}"}

    monkeypatch.setattr(email_service.resend.Emails, "send", _fake_resend)
    try:
        shop_ids.append(_create_shop(tok_a, f"Alice Shop {uuid4().hex[:5]}")[0])
        shop_ids.append(_create_shop(tok_b, f"Bilal Shop {uuid4().hex[:5]}")[0])
        pid_a = _publish_approved(tok_a, cat_id, "Gaming Mouse Pro", "Headphones")
        pid_b = _publish_approved(tok_b, cat_id, "Studio Headphones", "Gaming Mouse")
        prod_ids.extend([pid_a, pid_b])

        matches = client.post(
            f"/listings/{pid_a}/matches/refresh", headers=_auth(tok_a)
        ).json()
        assert any(m["candidate_product_id"] == pid_b for m in matches)

        offer = client.post(
            "/exchanges",
            headers=_auth(tok_a),
            json={
                "offered_product_id": pid_a,
                "requested_product_id": pid_b,
                "cash_topup_pkr": "1500.00",
                "cash_direction": "proposer_pays",
                "note": "Can meet in Gulberg",
            },
        )
        assert offer.status_code == 201
        eid = int(offer.json()["exchange_id"])
        ex_ids.append(eid)

        assert (
            client.get(f"/exchanges/{eid}/messages", headers=_auth(tok_c)).status_code
            == 403
        )
        counter = client.patch(
            f"/exchanges/{eid}/respond",
            headers=_auth(tok_b),
            json={"action": "counteroffer", "cash_topup_pkr": "2000.00"},
        )
        assert counter.status_code == 200
        assert counter.json()["status"] == "counteroffered"

        msg = client.post(
            f"/exchanges/{eid}/messages",
            headers=_auth(tok_a),
            json={"body": "Agreed on Rs. 2000 top-up."},
        )
        assert msg.status_code == 201
        assert (
            client.post(f"/exchanges/{eid}/confirm-terms", headers=_auth(tok_a)).json()[
                "status"
            ]
            == "negotiating"
        )
        locked = client.post(f"/exchanges/{eid}/confirm-terms", headers=_auth(tok_b))
        assert locked.json()["status"] == "terms_confirmed"

        client.post(f"/exchanges/{eid}/confirm-complete", headers=_auth(tok_a))
        done = client.post(f"/exchanges/{eid}/confirm-complete", headers=_auth(tok_b))
        assert done.json()["status"] == "completed"

        rev = client.post(
            f"/exchanges/{eid}/reviews",
            headers=_auth(tok_a),
            json={"rating": 5, "comment": "Smooth swap!"},
        )
        assert rev.status_code == 201
        dup_rev = client.post(
            f"/exchanges/{eid}/reviews",
            headers=_auth(tok_a),
            json={"rating": 4, "comment": "Duplicate"},
        )
        assert dup_rev.status_code == 409
        assert len(sent_emails) >= 4
    finally:
        _cleanup(
            exchange_ids=ex_ids,
            product_ids=prod_ids,
            shop_ids=shop_ids,
            user_ids=[uid_a, uid_b, uid_c],
        )


def test_moderation_security_guards_and_user_suspension() -> None:
    tok, uid = _signup_member("modtest")
    admin_tok = _login_admin()
    try:
        assert client.get("/admin/moderation/overview").status_code == 401
        assert (
            client.patch(
                "/admin/moderation/listings/999999",
                headers=_auth(tok),
                json={"listing_status": "active"},
            ).status_code
            == 403
        )
        susp = client.patch(
            f"/admin/moderation/users/{uid}/suspend",
            headers=_auth(admin_tok),
            json={"is_suspended": True, "reason": "Spam check"},
        )
        assert susp.status_code == 200
        assert client.get("/profile", headers=_auth(tok)).status_code == 403
    finally:
        _cleanup(user_ids=[uid])
