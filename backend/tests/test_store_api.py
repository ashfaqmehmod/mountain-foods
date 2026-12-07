import os
from uuid import uuid4

from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlmodel import Session

from my_store_api.config import BACKEND_DIR
from my_store_api.database import engine
from my_store_api.main import app
from my_store_api.models import Category, Order, Product, User, utc_now

load_dotenv(BACKEND_DIR / ".env")
client = TestClient(app)


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _signup_customer() -> tuple[str, int, str]:
    email = f"guest_{uuid4().hex[:8]}@store.com"
    resp = client.post(
        "/auth/signup",
        json={"name": "Guest Shopper", "email": email, "password": uuid4().hex},
    )
    assert resp.status_code == 201
    data = resp.json()
    return data["access_token"], int(data["user"]["id"]), str(data["user"]["role"])


def _login_seeded_admin() -> str:
    admin_pw = os.environ["SEED_ADMIN_PASSWORD"]
    resp = client.post(
        "/auth/login",
        json={"email": "admin@store.com", "password": admin_pw},
    )
    assert resp.status_code == 200
    assert resp.json()["user"]["role"] == "admin"
    return str(resp.json()["access_token"])


def _soft_delete_rows(
    session: Session,
    model_cls: type[Category] | type[Product] | type[Order] | type[User],
    row_ids: list[int],
) -> None:
    now = utc_now()
    for row_id in row_ids:
        row = session.get(model_cls, row_id)
        if row is not None and row.deleted_at is None:
            row.deleted_at = now
            session.add(row)


def _cleanup_test_artifacts(
    *,
    category_ids: list[int] | None = None,
    product_ids: list[int] | None = None,
    order_ids: list[int] | None = None,
    user_ids: list[int] | None = None,
    restore_stock: tuple[int, int] | None = None,
) -> None:
    # WHY cleanup helper: Tests hit the live local PostgreSQL DB, so soft-deleting
    # temporary rows keeps the storefront and admin UI clean after pytest runs.
    with Session(engine) as session:
        _soft_delete_rows(session, Order, order_ids or [])
        _soft_delete_rows(session, Product, product_ids or [])
        _soft_delete_rows(session, Category, category_ids or [])
        _soft_delete_rows(session, User, user_ids or [])
        if restore_stock is not None:
            product = session.get(Product, restore_stock[0])
            if product is not None:
                product.stock_quantity = restore_stock[1]
                session.add(product)
        session.commit()


def test_health_and_static_images() -> None:
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok", "database": "connected"}
    assert client.get("/static/images/categories/rice.jpg").status_code == 200
    assert client.get("/static/images/categories/placeholder.jpg").status_code == 200


def test_guest_to_auth_order_flow() -> None:
    cats = client.get("/categories")
    assert cats.status_code == 200
    prods = client.get(
        "/products",
        params={"category_id": cats.json()[0]["category_id"], "in_stock": True},
    )
    product = prods.json()[0]
    product_id = int(product["product_id"])
    initial_stock = int(product["stock_quantity"])

    unauth = client.post(
        "/orders", json={"items": [{"product_id": product_id, "quantity": 1}]}
    )
    assert unauth.status_code == 401

    user_ids: list[int] = []
    order_ids: list[int] = []
    try:
        token, user_id, role = _signup_customer()
        user_ids.append(user_id)
        assert role == "customer"

        bad_stock = client.post(
            "/orders",
            headers=_auth_header(token),
            json={"items": [{"product_id": product_id, "quantity": 999999}]},
        )
        assert bad_stock.status_code == 400

        created = client.post(
            "/orders",
            headers=_auth_header(token),
            json={"items": [{"product_id": product_id, "quantity": 1}]},
        )
        assert created.status_code == 201
        order_id = int(created.json()["order_id"])
        order_ids.append(order_id)

        after_prod = client.get(f"/products/{product_id}").json()
        assert after_prod["stock_quantity"] == initial_stock - 1
        my_orders = client.get("/orders/me", headers=_auth_header(token))
        assert my_orders.status_code == 200
        assert any(o["order_id"] == order_id for o in my_orders.json())
    finally:
        _cleanup_test_artifacts(
            order_ids=order_ids,
            user_ids=user_ids,
            restore_stock=(product_id, initial_stock),
        )


def test_customer_forbidden_on_admin_endpoints() -> None:
    user_ids: list[int] = []
    try:
        token, user_id, _ = _signup_customer()
        user_ids.append(user_id)
        headers = _auth_header(token)
        sample_product = {
            "name": "Nope",
            "category_id": 1,
            "unit_price": "100.00",
            "stock_quantity": 5,
        }
        assert (
            client.post(
                "/admin/categories", headers=headers, json={"name": "Nope"}
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/admin/products", headers=headers, json=sample_product
            ).status_code
            == 403
        )
        assert (
            client.put(
                "/admin/products/1", headers=headers, json=sample_product
            ).status_code
            == 403
        )
        assert client.delete("/admin/products/1", headers=headers).status_code == 403
        assert client.get("/admin/orders", headers=headers).status_code == 403
        assert (
            client.patch(
                "/admin/orders/1/status", headers=headers, json={"status": "confirmed"}
            ).status_code
            == 403
        )
    finally:
        _cleanup_test_artifacts(user_ids=user_ids)


def test_admin_catalog_and_order_workflow() -> None:
    admin_headers = _auth_header(_login_seeded_admin())
    category_ids: list[int] = []
    product_ids: list[int] = []
    order_ids: list[int] = []
    user_ids: list[int] = []

    try:
        cat_resp = client.post(
            "/admin/categories",
            headers=admin_headers,
            json={"name": f"Admin Test {uuid4().hex[:6]}"},
        )
        assert cat_resp.status_code == 201
        cat_id = int(cat_resp.json()["category_id"])
        category_ids.append(cat_id)

        prod_resp = client.post(
            "/admin/products",
            headers=admin_headers,
            json={
                "name": "Admin Test Tea 500 g",
                "category_id": cat_id,
                "unit_price": "850.00",
                "stock_quantity": 15,
            },
        )
        assert prod_resp.status_code == 201
        prod_id = int(prod_resp.json()["product_id"])
        product_ids.append(prod_id)

        upd_resp = client.put(
            f"/admin/products/{prod_id}",
            headers=admin_headers,
            json={
                "name": "Admin Test Tea Updated",
                "category_id": cat_id,
                "unit_price": "920.00",
                "stock_quantity": 20,
            },
        )
        assert upd_resp.status_code == 200
        assert upd_resp.json()["stock_quantity"] == 20

        cust_token, cust_id, _ = _signup_customer()
        user_ids.append(cust_id)
        order_resp = client.post(
            "/orders",
            headers=_auth_header(cust_token),
            json={"items": [{"product_id": prod_id, "quantity": 1}]},
        )
        assert order_resp.status_code == 201
        order_id = int(order_resp.json()["order_id"])
        order_ids.append(order_id)

        assert any(
            o["order_id"] == order_id
            for o in client.get("/admin/orders", headers=admin_headers).json()
        )
        assert (
            client.patch(
                f"/admin/orders/{order_id}/status",
                headers=admin_headers,
                json={"status": "confirmed"},
            ).json()["status"]
            == "confirmed"
        )
        delivered = client.patch(
            f"/admin/orders/{order_id}/status",
            headers=admin_headers,
            json={"status": "delivered"},
        )
        assert delivered.status_code == 200
        assert delivered.json()["delivered_at"] is not None
        assert (
            client.delete(
                f"/admin/products/{prod_id}", headers=admin_headers
            ).status_code
            == 204
        )
        assert client.get(f"/products/{prod_id}").status_code == 404
    finally:
        _cleanup_test_artifacts(
            category_ids=category_ids,
            product_ids=product_ids,
            order_ids=order_ids,
            user_ids=user_ids,
        )


def test_admin_forbidden_from_placing_orders() -> None:
    admin_headers = _auth_header(_login_seeded_admin())
    prods = client.get("/products", params={"in_stock": True, "limit": 1})
    assert prods.status_code == 200
    product_id = int(prods.json()[0]["product_id"])

    resp = client.post(
        "/orders",
        headers=admin_headers,
        json={"items": [{"product_id": product_id, "quantity": 1}]},
    )
    assert resp.status_code == 403


def test_seeded_accounts_and_product_404() -> None:
    user_pw = os.environ["SEED_USER_PASSWORD"]
    user_login = client.post(
        "/auth/login",
        json={"email": "user@store.com", "password": user_pw},
    )
    assert user_login.status_code == 200
    assert user_login.json()["user"]["role"] == "customer"
    assert client.get("/products/999999").status_code == 404


def _create_temp_product(admin_headers: dict[str, str], stock: int) -> tuple[int, int]:
    cat = client.post(
        "/admin/categories",
        headers=admin_headers,
        json={"name": f"Cancel Test {uuid4().hex[:6]}"},
    ).json()
    cat_id = int(cat["category_id"])
    prod = client.post(
        "/admin/products",
        headers=admin_headers,
        json={
            "name": "Cancel Test Basmati 1 kg",
            "category_id": cat_id,
            "unit_price": "450.00",
            "stock_quantity": stock,
        },
    ).json()
    return cat_id, int(prod["product_id"])


def test_auth_guards_run_before_missing_resource_404() -> None:
    sample = {
        "name": "Nope",
        "category_id": 1,
        "unit_price": "100.00",
        "stock_quantity": 5,
    }
    assert client.put("/admin/products/999999", json=sample).status_code == 401
    assert client.delete("/admin/products/999999").status_code == 401
    patch_url = "/admin/orders/999999/status"
    assert client.patch(patch_url, json={"status": "confirmed"}).status_code == 401
    assert client.get("/orders/999999").status_code == 401
    user_ids: list[int] = []
    try:
        token, user_id, _ = _signup_customer()
        user_ids.append(user_id)
        hdrs = _auth_header(token)
        put_res = client.put("/admin/products/999999", headers=hdrs, json=sample)
        assert put_res.status_code == 403
        assert client.delete("/admin/products/999999", headers=hdrs).status_code == 403
        patch_res = client.patch(
            patch_url, headers=hdrs, json={"status": "confirmed"}
        )
        assert patch_res.status_code == 403
    finally:
        _cleanup_test_artifacts(user_ids=user_ids)


def test_cancel_order_restores_stock_and_blocks_terminal_changes() -> None:
    admin_hdrs = _auth_header(_login_seeded_admin())
    category_ids: list[int] = []
    product_ids: list[int] = []
    order_ids: list[int] = []
    user_ids: list[int] = []
    try:
        cat_id, prod_id = _create_temp_product(admin_hdrs, stock=10)
        category_ids.append(cat_id)
        product_ids.append(prod_id)
        cust_token, cust_id, _ = _signup_customer()
        user_ids.append(cust_id)
        order = client.post(
            "/orders",
            headers=_auth_header(cust_token),
            json={"items": [{"product_id": prod_id, "quantity": 3}]},
        )
        order_id = int(order.json()["order_id"])
        order_ids.append(order_id)
        assert client.get(f"/products/{prod_id}").json()["stock_quantity"] == 7
        status_url = f"/admin/orders/{order_id}/status"
        cancel_res = client.patch(
            status_url, headers=admin_hdrs, json={"status": "cancelled"}
        )
        assert cancel_res.status_code == 200
        assert client.get(f"/products/{prod_id}").json()["stock_quantity"] == 10
        reopen_res = client.patch(
            status_url, headers=admin_hdrs, json={"status": "confirmed"}
        )
        assert reopen_res.status_code == 400
    finally:
        _cleanup_test_artifacts(
            category_ids=category_ids,
            product_ids=product_ids,
            order_ids=order_ids,
            user_ids=user_ids,
        )
