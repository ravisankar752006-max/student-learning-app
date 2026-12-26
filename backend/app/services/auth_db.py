"""SQLite database initialization and connection management for authentication."""

from contextlib import contextmanager
import os
from pathlib import Path
import sqlite3
from typing import Iterator

DB_PATH_ENV_VAR = "LEARNING_STUDIO_DB_PATH"

if os.getenv("VERCEL"):
    DEFAULT_DB_PATH = Path("/tmp/learning_studio.db")
else:
    DEFAULT_DB_PATH = (
        Path(__file__).resolve().parent.parent.parent / "data" / "learning_studio.db"
    )


def get_db_path(db_path: Path | str | None = None) -> Path:
    """Resolve the active SQLite database path (explicit arg > env var > default)."""
    if db_path is not None:
        return Path(db_path)

    env_path = os.environ.get(DB_PATH_ENV_VAR)
    if env_path and env_path.strip():
        return Path(env_path.strip())

    return DEFAULT_DB_PATH


_INITIALIZED_PATHS: set[str] = set()


def _create_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            avatar_url TEXT,
            created_at TEXT NOT NULL
        );
        """
    )
    existing_cols = {
        row["name"] for row in conn.execute("PRAGMA table_info(users);").fetchall()
    }
    if "avatar_url" not in existing_cols:
        conn.execute("ALTER TABLE users ADD COLUMN avatar_url TEXT;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS auth_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token_hash TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            revoked_at TEXT,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );
        """
    )
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_auth_sessions_token_hash
        ON auth_sessions (token_hash);
        """
    )
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_id
        ON auth_sessions (user_id);
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS email_otps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            full_name TEXT NOT NULL,
            code_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            verified INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        """
    )
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_email_otps_email
        ON email_otps (email);
        """
    )


@contextmanager
def get_db_connection(db_path: Path | str | None = None) -> Iterator[sqlite3.Connection]:
    """
    Open a short-lived, per-operation SQLite connection with foreign keys enabled.

    Commits automatically on clean exit, rolls back on error, and always closes
    the connection so no global SQLite connection is shared across requests.
    """
    resolved_path = get_db_path(db_path)
    resolved_path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(str(resolved_path))
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        path_key = str(resolved_path.resolve())
        if path_key not in _INITIALIZED_PATHS:
            _create_tables(conn)
            _INITIALIZED_PATHS.add(path_key)
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_auth_db(db_path: Path | str | None = None) -> Path:
    """Create the users, auth_sessions, and email_otps tables if they do not already exist."""
    resolved_path = get_db_path(db_path)
    with get_db_connection(resolved_path) as conn:
        _create_tables(conn)
    return resolved_path
