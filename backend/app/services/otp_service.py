"""Email OTP generation, SMTP delivery, verification, and user persistence."""

from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import os
from pathlib import Path
import secrets
import smtplib

from app.services.auth_db import get_db_connection
from app.services.auth_security import hash_token
from app.services.auth_service import (
    AuthValidationError,
    InvalidCredentialsError,
    authenticate_google_user,
    normalize_email,
    validate_full_name,
)
from app.services.mongo_store import (
    get_mongo_db,
    get_mongo_otp,
    mark_mongo_otp_attempt,
    save_mongo_otp,
    upsert_mongo_user,
)

OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _format_ts(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def _parse_ts(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _send_otp_via_smtp(recipient_email: str, full_name: str, otp_code: str) -> bool:
    """
    Send the 6-digit verification OTP via SMTP if SMTP_USER and SMTP_PASS are configured.
    Returns True if sent via SMTP, False if SMTP is not configured.
    """
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    if not smtp_user or not smtp_pass:
        return False

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip() or "smtp.gmail.com"
    smtp_port = int(os.getenv("SMTP_PORT", "587").strip() or "587")
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip() or smtp_user

    msg = EmailMessage()
    msg["Subject"] = f"LUMETRIX Verification Code: {otp_code}"
    msg["From"] = f"LUMETRIX <{smtp_from}>"
    msg["To"] = recipient_email
    msg.set_content(
        f"Hello {full_name},\n\n"
        f"Your LUMETRIX verification OTP code is: {otp_code}\n\n"
        f"This code expires in {OTP_EXPIRY_MINUTES} minutes. "
        f"If you did not request this login, you can safely ignore this email.\n\n"
        f"— LUMETRIX · Illuminate Your Potential."
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)
    return True


def request_email_otp(
    email: str,
    full_name: str | None = None,
    db_path: Path | str | None = None,
) -> dict:
    """Generate a 6-digit OTP, persist it to MongoDB/SQLite, and send via SMTP (or dev preview)."""
    clean_email = normalize_email(email)
    fallback_name = clean_email.split("@")[0].replace(".", " ").replace("_", " ").title()
    clean_name = validate_full_name(full_name if (full_name and full_name.strip()) else fallback_name)

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    code_hash = hash_token(f"{clean_email}:{otp_code}")
    now = _utc_now()
    expires_at = _format_ts(now + timedelta(minutes=OTP_EXPIRY_MINUTES))
    created_at = _format_ts(now)

    # Save to MongoDB if reachable
    mongo_saved = save_mongo_otp(
        email=clean_email,
        full_name=clean_name,
        code_hash=code_hash,
        expires_at=expires_at,
    )

    # Also save to SQLite so verification works seamlessly even without a local MongoDB daemon
    with get_db_connection(db_path) as conn:
        conn.execute("DELETE FROM email_otps WHERE email = ?;", (clean_email,))
        conn.execute(
            """
            INSERT INTO email_otps (email, full_name, code_hash, expires_at, attempts, verified, created_at)
            VALUES (?, ?, ?, ?, 0, 0, ?);
            """,
            (clean_email, clean_name, code_hash, expires_at, created_at),
        )

    sent_email = False
    try:
        sent_email = _send_otp_via_smtp(clean_email, clean_name, otp_code)
    except Exception as exc:
        raise AuthValidationError(f"Failed to send verification email via SMTP: {exc}") from exc

    db_backend = "mongodb" if mongo_saved else "sqlite"
    if sent_email:
        return {
            "email": clean_email,
            "message": f"A 6-digit verification OTP has been sent to {clean_email}.",
            "expires_in_minutes": OTP_EXPIRY_MINUTES,
            "delivery_mode": "email",
            "dev_otp": None,
            "database": db_backend,
        }

    print(f"[LUMETRIX OTP] Email={clean_email} Code={otp_code} (DB={db_backend})", flush=True)
    return {
        "email": clean_email,
        "message": f"Verification OTP generated for {clean_email}. Configure SMTP_USER & SMTP_PASS to email it directly.",
        "expires_in_minutes": OTP_EXPIRY_MINUTES,
        "delivery_mode": "dev_preview",
        "dev_otp": otp_code,
        "database": db_backend,
    }


def verify_email_otp(
    email: str,
    otp: str,
    full_name: str | None = None,
    remember_me: bool = True,
    db_path: Path | str | None = None,
) -> dict:
    """Verify the 6-digit OTP, save the user's login details to MongoDB + SQLite, and issue a session."""
    clean_email = normalize_email(email)
    clean_otp = "".join(ch for ch in (otp or "") if ch.isdigit())
    if len(clean_otp) != 6:
        raise AuthValidationError("Please enter the 6-digit verification OTP.")

    expected_hash = hash_token(f"{clean_email}:{clean_otp}")
    now = _utc_now()

    # Check MongoDB first if available, else SQLite
    record = get_mongo_otp(clean_email)
    using_mongo = record is not None

    if not using_mongo:
        with get_db_connection(db_path) as conn:
            row = conn.execute(
                """
                SELECT email, full_name, code_hash, expires_at, attempts, verified
                FROM email_otps
                WHERE email = ?
                ORDER BY id DESC
                LIMIT 1;
                """,
                (clean_email,),
            ).fetchone()
            record = dict(row) if row else None

    if not record:
        raise InvalidCredentialsError("No active verification OTP found for this email. Please request a new code.")

    if bool(record.get("verified")):
        raise InvalidCredentialsError("This OTP has already been used. Please request a new code.")

    if int(record.get("attempts", 0)) >= MAX_OTP_ATTEMPTS:
        raise InvalidCredentialsError("Too many incorrect OTP attempts. Please request a new code.")

    if _parse_ts(str(record["expires_at"])) <= now:
        raise InvalidCredentialsError("This verification OTP has expired. Please request a new code.")

    if record["code_hash"] != expected_hash:
        if using_mongo:
            mark_mongo_otp_attempt(clean_email, verified=False)
        with get_db_connection(db_path) as conn:
            conn.execute(
                "UPDATE email_otps SET attempts = attempts + 1 WHERE email = ?;",
                (clean_email,),
            )
        raise InvalidCredentialsError("Invalid verification OTP. Please check the 6-digit code and try again.")

    # Mark verified in MongoDB & SQLite
    if using_mongo:
        mark_mongo_otp_attempt(clean_email, verified=True)
    with get_db_connection(db_path) as conn:
        conn.execute(
            "UPDATE email_otps SET verified = 1, attempts = attempts + 1 WHERE email = ?;",
            (clean_email,),
        )

    resolved_name = (
        full_name.strip()
        if (full_name and full_name.strip())
        else str(record.get("full_name") or clean_email.split("@")[0])
    )

    # Save user details & login event to MongoDB (if reachable)
    mongo_ok = upsert_mongo_user(
        email=clean_email,
        full_name=resolved_name,
        auth_provider="email_otp",
    )

    # Create/authenticate user & issue Bearer session token in SQLite
    auth_result = authenticate_google_user(
        email=clean_email,
        full_name=resolved_name,
        remember_me=remember_me,
        db_path=db_path,
    )
    auth_result["database"] = "mongodb" if (mongo_ok or get_mongo_db() is not None) else "sqlite"
    return auth_result
