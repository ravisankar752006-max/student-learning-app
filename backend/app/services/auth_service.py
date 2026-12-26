"""Authentication business logic: user registration, login, session lookup, and logout."""

from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import re
import sqlite3
from urllib.parse import quote
import httpx

from app.services.auth_db import get_db_connection
from app.services.auth_security import (
    MAX_PASSWORD_LENGTH,
    MIN_PASSWORD_LENGTH,
    generate_session_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.services.email_service import send_welcome_email
from app.services.mongo_store import upsert_mongo_user

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
MAX_EMAIL_LENGTH = 254
MAX_FULL_NAME_LENGTH = 120

DEFAULT_SESSION_HOURS = 24
REMEMBER_ME_DAYS = 7


class AuthValidationError(ValueError):
    """Raised when registration or login input fails validation."""


class DuplicateEmailError(ValueError):
    """Raised when attempting to register an already-used email address."""


class InvalidCredentialsError(ValueError):
    """Raised when login email or password is incorrect."""


class InvalidSessionError(ValueError):
    """Raised when a session token is missing, unknown, expired, or revoked."""


def _utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def _format_timestamp(dt: datetime) -> str:
    """Format a UTC datetime as an ISO-8601 string."""
    return dt.astimezone(timezone.utc).isoformat()


def _parse_timestamp(value: str) -> datetime:
    """Parse an ISO-8601 UTC timestamp string back into a datetime object."""
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def normalize_email(email: str) -> str:
    """Strip whitespace, lowercase, and validate an email address."""
    cleaned = email.strip().lower()
    if not cleaned or len(cleaned) > MAX_EMAIL_LENGTH or not EMAIL_RE.match(cleaned):
        raise AuthValidationError("Please provide a valid email address.")
    return cleaned


def validate_full_name(full_name: str) -> str:
    """Validate and clean a user's full name."""
    cleaned = " ".join(full_name.strip().split())
    if not cleaned:
        raise AuthValidationError("Full name is required.")
    if len(cleaned) > MAX_FULL_NAME_LENGTH:
        raise AuthValidationError(
            f"Full name must be at most {MAX_FULL_NAME_LENGTH} characters."
        )
    return cleaned


def validate_password(password: str) -> None:
    """Enforce minimum and maximum password length requirements."""
    if not password or len(password) < MIN_PASSWORD_LENGTH:
        raise AuthValidationError(
            f"Password must be at least {MIN_PASSWORD_LENGTH} characters long."
        )
    if len(password) > MAX_PASSWORD_LENGTH:
        raise AuthValidationError(
            f"Password must be at most {MAX_PASSWORD_LENGTH} characters long."
        )


def _default_gmail_avatar_url(email: str) -> str:
    """Return a default Google/Gmail profile avatar lookup URL for the user's email."""
    cleaned = email.strip().lower()
    return f"https://unavatar.io/google/{quote(cleaned, safe='')}?fallback=false"


def _public_user(row: sqlite3.Row) -> dict:
    """Build a safe public user dictionary without exposing password_hash."""
    email = str(row["email"])
    keys = row.keys()
    avatar_url = row["avatar_url"] if "avatar_url" in keys else None
    return {
        "id": int(row["id"]),
        "full_name": str(row["full_name"]),
        "email": email,
        "created_at": str(row["created_at"]),
        "avatar_url": str(avatar_url) if avatar_url else None,
        "default_avatar_url": _default_gmail_avatar_url(email),
    }


def _create_session(
    conn: sqlite3.Connection,
    user_id: int,
    remember_me: bool = False,
) -> tuple[str, str]:
    """Create a new opaque session token, store only its SHA-256 hash, and return (token, expires_at)."""
    now = _utc_now()
    lifetime = timedelta(days=REMEMBER_ME_DAYS) if remember_me else timedelta(hours=DEFAULT_SESSION_HOURS)
    expires_at = _format_timestamp(now + lifetime)
    created_at = _format_timestamp(now)

    raw_token = generate_session_token()
    token_digest = hash_token(raw_token)

    conn.execute(
        """
        INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at, revoked_at)
        VALUES (?, ?, ?, ?, NULL);
        """,
        (token_digest, user_id, created_at, expires_at),
    )
    return raw_token, expires_at


def register_user(
    full_name: str,
    email: str,
    password: str,
    db_path: Path | str | None = None,
) -> dict:
    """Validate inputs, create a new user with a salted scrypt hash, and start a 24h session."""
    clean_name = validate_full_name(full_name)
    clean_email = normalize_email(email)
    validate_password(password)

    password_digest = hash_password(password)
    created_at = _format_timestamp(_utc_now())

    with get_db_connection(db_path) as conn:
        try:
            cursor = conn.execute(
                """
                INSERT INTO users (full_name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?);
                """,
                (clean_name, clean_email, password_digest, created_at),
            )
        except sqlite3.IntegrityError as exc:
            raise DuplicateEmailError(
                "An account with this email address already exists."
            ) from exc

        user_id = int(cursor.lastrowid)
        raw_token, expires_at = _create_session(conn, user_id=user_id, remember_me=False)

    upsert_mongo_user(email=clean_email, full_name=clean_name, auth_provider="password")
    welcome_sent = send_welcome_email(clean_email, clean_name)

    return {
        "access_token": raw_token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "is_new_user": True,
        "welcome_email_sent": welcome_sent,
        "user": {
            "id": user_id,
            "full_name": clean_name,
            "email": clean_email,
            "created_at": created_at,
        },
    }


def authenticate_user(
    email: str,
    password: str,
    remember_me: bool = False,
    db_path: Path | str | None = None,
) -> dict:
    """Verify user credentials and issue a new session (24h default, 7 days if remember_me)."""
    clean_email = normalize_email(email)
    if not password:
        raise AuthValidationError("Password is required.")
    if len(password) > MAX_PASSWORD_LENGTH:
        raise InvalidCredentialsError("Invalid email or password.")

    with get_db_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT id, full_name, email, password_hash, avatar_url, created_at
            FROM users
            WHERE email = ?;
            """,
            (clean_email,),
        ).fetchone()

        if row is None or not verify_password(password, row["password_hash"]):
            raise InvalidCredentialsError("Invalid email or password.")

        raw_token, expires_at = _create_session(
            conn,
            user_id=int(row["id"]),
            remember_me=remember_me,
        )
        user_public = _public_user(row)

    return {
        "access_token": raw_token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "user": user_public,
    }


def verify_google_id_token(credential: str) -> tuple[str, str]:
    """Verify a Google Identity Services JWT credential via Google's tokeninfo endpoint."""
    if not credential or not credential.strip():
        raise AuthValidationError("Google credential token is required.")

    try:
        resp = httpx.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": credential.strip()},
            timeout=10.0,
        )
    except httpx.HTTPError as exc:
        raise InvalidCredentialsError(
            "Could not reach Google to verify your sign-in token. Please try again."
        ) from exc

    if resp.status_code != 200:
        raise InvalidCredentialsError("Google sign-in token is invalid or expired.")

    payload = resp.json()
    expected_aud = os.getenv("GOOGLE_CLIENT_ID") or os.getenv("VITE_GOOGLE_CLIENT_ID")
    if expected_aud and payload.get("aud") != expected_aud:
        raise InvalidCredentialsError("Google token audience does not match this application.")

    if str(payload.get("email_verified", "")).lower() != "true":
        raise InvalidCredentialsError("Your Google account email must be verified.")

    email = payload.get("email") or ""
    full_name = payload.get("name") or payload.get("given_name") or email.split("@")[0]
    return email, full_name


def authenticate_google_user(
    credential: str | None = None,
    email: str | None = None,
    full_name: str | None = None,
    remember_me: bool = True,
    db_path: Path | str | None = None,
) -> dict:
    """Sign in or auto-provision a user via Google Sign-In and issue a Bearer session."""
    if credential:
        email, full_name = verify_google_id_token(credential)

    if not email:
        raise AuthValidationError("Google account email is required.")

    clean_email = normalize_email(email)
    clean_name = validate_full_name(full_name or clean_email.split("@")[0])
    created_at = _format_timestamp(_utc_now())
    is_new_user = False

    with get_db_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT id, full_name, email, created_at
            FROM users
            WHERE email = ?;
            """,
            (clean_email,),
        ).fetchone()

        if row is None:
            is_new_user = True
            random_password = generate_session_token()
            password_digest = hash_password(random_password)
            cursor = conn.execute(
                """
                INSERT INTO users (full_name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?);
                """,
                (clean_name, clean_email, password_digest, created_at),
            )
            user_id = int(cursor.lastrowid)
            user_public = {
                "id": user_id,
                "full_name": clean_name,
                "email": clean_email,
                "created_at": created_at,
            }
        else:
            user_id = int(row["id"])
            user_public = _public_user(row)

        raw_token, expires_at = _create_session(
            conn,
            user_id=user_id,
            remember_me=remember_me,
        )

    upsert_mongo_user(
        email=clean_email,
        full_name=user_public["full_name"],
        auth_provider="google",
    )
    welcome_sent = send_welcome_email(clean_email, user_public["full_name"]) if is_new_user else False

    return {
        "access_token": raw_token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "is_new_user": is_new_user,
        "welcome_email_sent": welcome_sent,
        "user": user_public,
    }


def get_user_by_token(
    raw_token: str,
    db_path: Path | str | None = None,
) -> dict:
    """Validate an opaque Bearer token (exists, not revoked, not expired) and return public user info."""
    if not raw_token or not raw_token.strip():
        raise InvalidSessionError("Authentication token is missing.")

    token_digest = hash_token(raw_token.strip())
    now = _utc_now()

    with get_db_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT
                u.id,
                u.full_name,
                u.email,
                u.avatar_url,
                u.created_at,
                s.expires_at,
                s.revoked_at
            FROM auth_sessions AS s
            INNER JOIN users AS u ON u.id = s.user_id
            WHERE s.token_hash = ?;
            """,
            (token_digest,),
        ).fetchone()

    if row is None:
        raise InvalidSessionError("Invalid or unrecognized authentication token.")

    if row["revoked_at"] is not None:
        raise InvalidSessionError("This session has been logged out.")

    if _parse_timestamp(row["expires_at"]) <= now:
        raise InvalidSessionError("This session has expired. Please log in again.")

    return _public_user(row)


def revoke_session(
    raw_token: str,
    db_path: Path | str | None = None,
) -> None:
    """Revoke the active session associated with raw_token."""
    # Ensure the token belongs to a currently valid, non-revoked, non-expired session.
    get_user_by_token(raw_token, db_path=db_path)

    token_digest = hash_token(raw_token.strip())
    revoked_at = _format_timestamp(_utc_now())

    with get_db_connection(db_path) as conn:
        conn.execute(
            """
            UPDATE auth_sessions
            SET revoked_at = ?
            WHERE token_hash = ? AND revoked_at IS NULL;
            """,
            (revoked_at, token_digest),
        )


def update_user_avatar(
    user_id: int,
    avatar_url: str | None,
    db_path: Path | str | None = None,
) -> tuple[dict, str | None]:
    """Update a user's custom avatar URL (or None for Gmail default) and return (user, previous_url)."""
    with get_db_connection(db_path) as conn:
        existing = conn.execute(
            "SELECT avatar_url FROM users WHERE id = ?;",
            (user_id,),
        ).fetchone()
        if existing is None:
            raise InvalidSessionError("User account no longer exists.")

        previous_url = str(existing["avatar_url"]) if existing["avatar_url"] else None
        conn.execute(
            "UPDATE users SET avatar_url = ? WHERE id = ?;",
            (avatar_url, user_id),
        )
        row = conn.execute(
            """
            SELECT id, full_name, email, avatar_url, created_at
            FROM users
            WHERE id = ?;
            """,
            (user_id,),
        ).fetchone()

    return _public_user(row), previous_url
