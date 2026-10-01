import secrets
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from crypto import decrypt, encrypt
from database import get_cyphers_collection
from limiter import limiter
from models import Cypher, CypherReveal, CypherWrite, compute_expiration
from security import require_api_key

router = APIRouter(prefix="/cyphers", tags=["cyphers"], dependencies=[Depends(require_api_key)])


def _create_cypher(cypher: str, expiration: datetime, expire_on_read: bool) -> str:
    token = secrets.token_urlsafe(32)
    get_cyphers_collection().insert_one({
        "uuid": str(uuid4()),
        "token": token,
        "cypher": encrypt(cypher),
        "expiration": expiration,
        "expire_on_read": expire_on_read,
    })
    return token


def _read_cypher(token: str) -> dict | None:
    collection = get_cyphers_collection()
    # Atomic fetch-and-delete: the read is the burn, race-free.
    doc = collection.find_one_and_delete({"token": token, "expire_on_read": {"$ne": False}})
    if doc is None:
        doc = collection.find_one({"token": token, "expire_on_read": False})
    if doc is not None:
        doc["cypher"] = decrypt(doc["cypher"])
    return doc


@router.post("", response_model=Cypher, status_code=201)
@limiter.limit("10/minute")
def store_cypher(request: Request, response: Response, payload: CypherWrite) -> dict:
    # slowapi's header injection needs a concrete Response to attach
    # X-RateLimit-*/Retry-After to, since this returns a plain dict — the
    # decorator only checks kwargs for `response`, hence the parameter name.
    expiration = compute_expiration(payload.expiration_time)
    token = _create_cypher(payload.cypher, expiration, payload.expire_on_read)
    return {"token": token, "expiration": expiration}


@router.get("/{token}", response_model=CypherReveal)
@limiter.limit("20/minute")
def retrieve_cypher(request: Request, response: Response, token: str) -> dict:
    doc = _read_cypher(token)
    if doc is None:
        raise HTTPException(status_code=404, detail="Secret not found.")
    if doc["expiration"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=404, detail="Secret expired.")
    return doc
