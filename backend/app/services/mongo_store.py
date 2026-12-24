"""MongoDB persistence layer for LUMETRIX users, login history, and email OTPs."""

from datetime import datetime, timezone
import os
from typing import Any

try:
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError
except ImportError:
    MongoClient = None  # type: ignore[assignment]
    PyMongoError = Exception  # type: ignore[assignment,misc]

MONGODB_URI_ENV = "MONGODB_URI"
MONGODB_DB_ENV = "MONGODB_DB_NAME"
DEFAULT_DB_NAME = "lumetrix_db"

_cached_client: Any = None
_mongo_checked: bool = False
_mongo_available: bool = False


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_mongo_db():
    """
    Return the active MongoDB database handle if MONGODB_URI is reachable, else None.
    Uses a short 2s selection timeout so local development without MongoDB never stalls.
    """
    global _cached_client, _mongo_checked, _mongo_available

    if MongoClient is None:
        return None

    uri = os.getenv(MONGODB_URI_ENV, "").strip()
    if not uri:
        return None

    db_name = os.getenv(MONGODB_DB_ENV, DEFAULT_DB_NAME).strip() or DEFAULT_DB_NAME

    if _mongo_checked and not _mongo_available:
        return None

    try:
        if _cached_client is None:
            _cached_client = MongoClient(
                uri,
                serverSelectionTimeoutMS=2000,
                connectTimeoutMS=2000,
            )
            _cached_client.admin.command("ping")
            db = _cached_client[db_name]
            db["users"].create_index("email", unique=True)
            db["email_otps"].create_index("email")
            _mongo_available = True
            _mongo_checked = True
        return _cached_client[db_name]
    except PyMongoError:
        _mongo_available = False
        _mongo_checked = True
        _cached_client = None
        return None


def upsert_mongo_user(
    *,
    email: str,
    full_name: str,
    auth_provider: str = "email_otp",
) -> bool:
    """Save or update an authenticated user's profile and login metadata in MongoDB."""
    db = get_mongo_db()
    if db is None:
        return False

    now = _utc_iso()
    try:
        db["users"].update_one(
            {"email": email},
            {
                "$set": {
                    "full_name": full_name,
                    "auth_provider": auth_provider,
                    "last_login_at": now,
                },
                "$setOnInsert": {
                    "email": email,
                    "created_at": now,
                },
                "$inc": {"login_count": 1},
            },
            upsert=True,
        )
        db["login_events"].insert_one(
            {
                "email": email,
                "full_name": full_name,
                "auth_provider": auth_provider,
                "logged_in_at": now,
            }
        )
        return True
    except PyMongoError:
        return False


def save_mongo_otp(
    *,
    email: str,
    full_name: str,
    code_hash: str,
    expires_at: str,
) -> bool:
    """Store a pending 6-digit OTP hash in MongoDB."""
    db = get_mongo_db()
    if db is None:
        return False

    try:
        db["email_otps"].update_one(
            {"email": email},
            {
                "$set": {
                    "email": email,
                    "full_name": full_name,
                    "code_hash": code_hash,
                    "expires_at": expires_at,
                    "attempts": 0,
                    "verified": False,
                    "created_at": _utc_iso(),
                }
            },
            upsert=True,
        )
        return True
    except PyMongoError:
        return False


def get_mongo_otp(email: str) -> dict[str, Any] | None:
    """Fetch the latest pending OTP record from MongoDB if available."""
    db = get_mongo_db()
    if db is None:
        return None
    try:
        return db["email_otps"].find_one({"email": email})
    except PyMongoError:
        return None


def mark_mongo_otp_attempt(email: str, *, verified: bool = False) -> None:
    """Increment OTP attempts or mark the OTP verified in MongoDB."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        update: dict[str, Any] = {"$inc": {"attempts": 1}}
        if verified:
            update["$set"] = {"verified": True, "verified_at": _utc_iso()}
        db["email_otps"].update_one({"email": email}, update)
    except PyMongoError:
        pass
