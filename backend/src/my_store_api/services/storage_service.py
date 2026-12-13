from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from ..config import BACKEND_DIR, get_settings

ALLOWED_MIME_TO_EXT = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

UPLOAD_DIR = BACKEND_DIR / "static" / "uploads"


def ensure_upload_dir() -> Path:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    return UPLOAD_DIR


def _has_valid_image_magic_bytes(data: bytes, extension: str) -> bool:
    # WHY magic bytes check: Prevents spoofed Content-Type headers from
    # saving non-image payloads into the public static directory.
    if extension == ".jpg":
        return data.startswith(b"\xff\xd8\xff")
    if extension == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if extension == ".webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


async def save_uploaded_product_image(upload: UploadFile) -> str:
    """Validate MIME, magic bytes, and size, then persist under /static/uploads."""
    content_type = (upload.content_type or "").lower().strip()
    extension = ALLOWED_MIME_TO_EXT.get(content_type)
    if extension is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, and WebP images are supported.",
        )

    max_bytes = get_settings().max_upload_bytes
    raw = await upload.read(max_bytes + 1)
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(raw) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Image exceeds the 5 MB upload limit.",
        )
    if not _has_valid_image_magic_bytes(raw, extension):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File bytes do not match the declared image format.",
        )

    filename = f"{uuid4().hex}{extension}"
    target = ensure_upload_dir() / filename
    target.write_bytes(raw)
    return f"/static/uploads/{filename}"
