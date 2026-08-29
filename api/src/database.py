# Shared MongoDB client and collection access.
import logging
import time

from pymongo import MongoClient
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from config import settings

logger = logging.getLogger(__name__)

_client: MongoClient = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000, tz_aware=True)
_db = _client[settings.mongo_db_name]

_INDEX_RETRY_ATTEMPTS = 5
_INDEX_RETRY_DELAY_SECONDS = 2


def get_cyphers_collection() -> Collection:
    return _db["cyphers"]


def get_files_collection() -> Collection:
    return _db["files"]


def ping() -> bool:
    try:
        _client.admin.command("ping")
        return True
    except Exception:
        return False


def ensure_indexes() -> None:
    # Retries a few times so the API doesn't crash if Mongo is still starting up.
    last_error: PyMongoError | None = None
    for attempt in range(1, _INDEX_RETRY_ATTEMPTS + 1):
        try:
            _create_indexes()
            return
        except PyMongoError as exc:
            last_error = exc
            if attempt < _INDEX_RETRY_ATTEMPTS:
                logger.warning(
                    "ensure_indexes: Mongo not ready (attempt %d/%d), retrying in %ds: %s",
                    attempt, _INDEX_RETRY_ATTEMPTS, _INDEX_RETRY_DELAY_SECONDS, exc,
                )
                time.sleep(_INDEX_RETRY_DELAY_SECONDS)
    assert last_error is not None
    raise last_error


def _create_indexes() -> None:
    for collection in (get_cyphers_collection(), get_files_collection()):
        collection.create_index("uuid", unique=True)
        collection.create_index("token", unique=True)
        collection.create_index("expiration", expireAfterSeconds=0)
