from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import cyphers
from config import settings
from database import ensure_indexes, ping


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_indexes()
    yield


app = FastAPI(title="PassLink API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cyphers.router)


@app.get("/health", tags=["health"])
def health() -> dict:
    return {
        "service": "PassLink API",
        "status": "ok" if ping() else "degraded",
        "docs": "/docs",
    }
