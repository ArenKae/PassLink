import secrets
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from config import settings
from crypto import decrypt, decrypt_from_bytes, encrypt_to_bytes
from database import get_files_collection
from limiter import limiter
from models import File, FileReveal, FileWrite, compute_expiration
from security import require_api_key

router = APIRouter(prefix="/files", tags=["files"], dependencies=[Depends(require_api_key)])

# Filename/mimetype/content are packed together client-side before
# encryption, so the plaintext blob is somewhat larger than the raw file.
# The server never unpacks it (it only ever sees ciphertext), so this is a
# generous sanity ceiling rather than an exact accounting: AES-GCM adds a
# 12-byte IV + 16-byte auth tag, and the packed header (length-prefixed
# filename + mimetype) gets a fixed margin far beyond any real filename.
_AES_GCM_OVERHEAD_BYTES = 12 + 16
_PACKED_HEADER_MARGIN_BYTES = 4096
_MAX_BLOB_LENGTH = (
    (settings.max_file_size_bytes + _AES_GCM_OVERHEAD_BYTES + _PACKED_HEADER_MARGIN_BYTES + 2) // 3
) * 4

_FERNET_OVERHEAD_BYTES = 73
_MONGO_MAX_BLOB_BYTES = 16 * 1024 * 1024 - 1024
if _MAX_BLOB_LENGTH + _FERNET_OVERHEAD_BYTES > _MONGO_MAX_BLOB_BYTES:
    raise RuntimeError(
        f"MAX_FILE_SIZE_BYTES={settings.max_file_size_bytes} can't fit in a MongoDB document (16 MiB) "
        "once base64-encoded and encrypted — lower it."
    )


def _create_file(blob: str, expiration: datetime, expire_on_read: bool) -> str:
    token = secrets.token_urlsafe(32)
    get_files_collection().insert_one({
        "uuid": str(uuid4()),
        "token": token,
        "blob": encrypt_to_bytes(blob),
        "expiration": expiration,
        "expire_on_read": expire_on_read,
    })
    return token


def _read_file(token: str) -> dict | None:
    collection = get_files_collection()
    # Atomic fetch-and-delete: the read is the burn, race-free.
    doc = collection.find_one_and_delete({"token": token, "expire_on_read": {"$ne": False}})
    if doc is None:
        doc = collection.find_one({"token": token, "expire_on_read": False})
    if doc is not None:
        blob = doc["blob"]
        doc["blob"] = decrypt(blob) if isinstance(blob, str) else decrypt_from_bytes(blob)
    return doc


@router.post("", response_model=File, status_code=201)
@limiter.limit("5/minute")
def store_file(request: Request, response: Response, payload: FileWrite) -> dict:
    # slowapi's header injection needs a concrete Response to attach
    # X-RateLimit-*/Retry-After to, since this returns a plain dict — the
    # decorator only checks kwargs for `response`, hence the parameter name.
    if len(payload.blob) > _MAX_BLOB_LENGTH:
        raise HTTPException(status_code=413, detail="File too large.")
    expiration = compute_expiration(payload.expiration_time)
    token = _create_file(payload.blob, expiration, payload.expire_on_read)
    return {"token": token, "expiration": expiration}


@router.get("/{token}", response_model=FileReveal)
@limiter.limit("20/minute")
def retrieve_file(request: Request, response: Response, token: str) -> dict:
    doc = _read_file(token)
    if doc is None:
        raise HTTPException(status_code=404, detail="File not found.")
    if doc["expiration"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=404, detail="File expired.")
    return doc
