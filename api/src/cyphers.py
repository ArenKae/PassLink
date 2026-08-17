import secrets
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from crypto import decrypt, encrypt
from database import get_cyphers_collection
from limiter import limiter
from models import Cypher, CypherExpiration, CypherReveal, CypherWrite
from security import require_api_key

router = APIRouter(prefix="/cyphers", tags=["cyphers"], dependencies=[Depends(require_api_key)])

EXPIRATION_DELTAS: dict[CypherExpiration, timedelta] = {
    "3m": timedelta(minutes=3),
    "5m": timedelta(minutes=5),
    "15m": timedelta(minutes=15),
    "1h": timedelta(hours=1),
    "3h": timedelta(hours=3),
    "1d": timedelta(days=1),
    "3d": timedelta(days=3),
    "1w": timedelta(weeks=1),
}


def _compute_expiration(expiration_time: CypherExpiration) -> datetime:
    return datetime.now(timezone.utc) + EXPIRATION_DELTAS[expiration_time]


def _create_cypher(cypher: str, expiration: datetime) -> str:
    token = secrets.token_urlsafe(32)
    get_cyphers_collection().insert_one({
        "uuid": str(uuid4()),
        "token": token,
        "cypher": encrypt(cypher),
        "expiration": expiration,
    })
    return token


def _pop_cypher(token: str) -> dict | None:
    # Atomic fetch-and-delete: the read is the burn, race-free.
    doc = get_cyphers_collection().find_one_and_delete({"token": token})
    if doc is not None:
        doc["cypher"] = decrypt(doc["cypher"])
    return doc


@router.post("", response_model=Cypher, status_code=201)
@limiter.limit("10/minute")
def store_cypher(request: Request, response: Response, payload: CypherWrite) -> dict:
    # slowapi's header injection needs a concrete Response to attach
    # X-RateLimit-*/Retry-After to, since this returns a plain dict — the
    # decorator only checks kwargs for `response`, hence the parameter name.
    expiration = _compute_expiration(payload.expiration_time)
    token = _create_cypher(payload.cypher, expiration)
    return {"token": token, "expiration": expiration}


@router.get("/{token}", response_model=CypherReveal)
@limiter.limit("20/minute")
def retrieve_cypher(request: Request, response: Response, token: str) -> dict:
    doc = _pop_cypher(token)
    if doc is None:
        raise HTTPException(status_code=404, detail="Secret not found.")
    if doc["expiration"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=404, detail="Secret expired.")
    return doc
