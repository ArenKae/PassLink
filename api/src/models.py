# Pydantic models for cyphers (encrypted/plain secrets shared via a
# self-destructing, expiring link).
from datetime import datetime, timedelta, timezone
from typing import Literal

from pydantic import BaseModel, Field

CypherExpiration = Literal["3m", "5m", "15m", "1h", "3h", "1d", "3d", "1w"]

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


def compute_expiration(expiration_time: CypherExpiration) -> datetime:
    return datetime.now(timezone.utc) + EXPIRATION_DELTAS[expiration_time]


class CypherWrite(BaseModel):
    cypher: str = Field(min_length=1)
    expiration_time: CypherExpiration
    expire_on_read: bool = True


class Cypher(BaseModel):
    token: str
    expiration: datetime


class CypherReveal(BaseModel):
    token: str
    cypher: str
    expiration: datetime
    expire_on_read: bool = True


class FileWrite(BaseModel):
    blob: str = Field(min_length=1)
    expiration_time: CypherExpiration
    expire_on_read: bool = True


class File(BaseModel):
    token: str
    expiration: datetime


class FileReveal(BaseModel):
    token: str
    blob: str
    expiration: datetime
    expire_on_read: bool = True
