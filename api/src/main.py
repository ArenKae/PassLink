from contextlib import asynccontextmanager
import json

from fastapi import FastAPI
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

import cyphers
import files
from config import settings
from database import ensure_indexes, ping
from limiter import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_indexes()
    yield


app = FastAPI(title="PassLink API", lifespan=lifespan)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cyphers.router)
app.include_router(files.router)


@app.get("/", tags=["health"])
def root() -> Response:
    # Identifies the service (useful to quickly check which API is answering
    # a given URL/port) without requiring an API key.
    body = {"service": "PassLink API", "docs": "/docs"}
    return Response(content=json.dumps(body) + "\n", media_type="application/json")


@app.get("/health", tags=["health"])
def health() -> Response:
    mongo_ok = ping()
    body = {"status": "ok" if mongo_ok else "degraded", "mongo": "ok" if mongo_ok else "ko"}
    return Response(content=json.dumps(body) + "\n", media_type="application/json")