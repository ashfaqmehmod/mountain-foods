import base64
import hashlib
import hmac
import json
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

from fastapi import HTTPException, status
from sqlmodel import Session

from .. import crud
from ..config import get_settings
from ..models import User, UserRole
from ..schemas import AuthResponse, LoginRequest, SignupRequest, UserRead

SCRYPT_N = 16384
SCRYPT_R = 8
SCRYPT_P = 1


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using stdlib `scrypt` and a random salt."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        plain_password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
    )
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(plain_password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored `scrypt` hash safely."""
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "scrypt":
        return False
    salt = bytes.fromhex(parts[1])
    expected = bytes.fromhex(parts[2])
    candidate = hashlib.scrypt(
        plain_password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
    )
    # WHY compare_digest: Prevents timing attacks when comparing password hashes.
    return hmac.compare_digest(candidate, expected)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def create_access_token(user: User) -> str:
    """Create a signed HS256 JWT containing user identity and role."""
    settings = get_settings()
    expires_at = datetime.now(UTC) + timedelta(minutes=settings.jwt_expire_minutes)
    header = _b64url_encode(b'{"alg":"HS256","typ":"JWT"}')
    payload_dict = {
        "sub": str(user.id),
        "email": user.email,
        "role": UserRole(user.role).value,
        "exp": int(expires_at.timestamp()),
    }
    payload = _b64url_encode(
        json.dumps(payload_dict, separators=(",", ":")).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    signature = hmac.new(
        settings.jwt_secret_key.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()
    return f"{header}.{payload}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict[str, Any]:
    """Validate an HS256 JWT signature and expiration, returning claims."""
    segments = token.split(".")
    if len(segments) != 3:
        raise ValueError("Invalid token format.")

    signing_input = f"{segments[0]}.{segments[1]}".encode("ascii")
    expected_sig = hmac.new(
        get_settings().jwt_secret_key.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()
    actual_sig = _b64url_decode(segments[2])
    if not hmac.compare_digest(actual_sig, expected_sig):
        raise ValueError("Invalid token signature.")

    claims: dict[str, Any] = json.loads(_b64url_decode(segments[1]))
    if int(claims.get("exp", 0)) < int(datetime.now(UTC).timestamp()):
        raise ValueError("Token has expired.")
    return claims


def build_auth_response(user: User) -> AuthResponse:
    assert user.id is not None
    return AuthResponse(
        access_token=create_access_token(user),
        user=UserRead(
            id=user.id,
            name=user.name,
            email=user.email,
            role=UserRole(user.role),
        ),
    )


def signup_user(session: Session, payload: SignupRequest) -> AuthResponse:
    normalized_email = payload.email.strip().lower()
    if crud.get_user_by_email(session, normalized_email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    # WHY force customer role: Public signup never trusts client-supplied roles.
    user = User(
        name=payload.name,
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        role=UserRole.customer,
    )
    saved = crud.save_user(session, user)
    return build_auth_response(saved)


def authenticate_user(session: Session, payload: LoginRequest) -> AuthResponse:
    user = crud.get_user_by_email(session, payload.email)
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if user.is_suspended:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended.",
        )
    return build_auth_response(user)
