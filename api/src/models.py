# Pydantic models for cyphers (encrypted/plain secrets shared via a
# self-destructing, expiring link).
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

CypherExpiration = Literal["1m", "3m", "5m", "15m", "1h", "3h", "1d", "3d", "1w"]


class CypherWrite(BaseModel):
    cypher: str = Field(min_length=1)
    expiration_time: CypherExpiration


class Cypher(BaseModel):
    token: str
    expiration: datetime


class CypherReveal(BaseModel):
    token: str
    cypher: str
    expiration: datetime
