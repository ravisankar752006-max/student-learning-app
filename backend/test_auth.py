r"""
Stage P2B-1 Verification Script: Tests SQLite user registration, scrypt password
hashing, opaque Bearer sessions, /me, logout, expiry, revocation, and persistence.

Run from the project root:
    backend\venv\Scripts\python.exe backend\test_auth.py
"""

from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sqlite3
import tempfile

from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_db import DB_PATH_ENV_VAR, init_auth_db
from app.services.auth_security import hash_token


def run_tests() -> None:
    """Execute all 16 authentication unit and integration tests on an isolated temp DB."""
    passed = 0
    total = 16

    print("=" * 65)
    print("STAGE P2B-1: BACKEND AUTHENTICATION TEST SUITE")
    print("=" * 65)

    previous_db_env = os.environ.get(DB_PATH_ENV_VAR)
    with tempfile.TemporaryDirectory() as tmp_dir:
        temp_db = Path(tmp_dir) / "test_auth.db"
        os.environ[DB_PATH_ENV_VAR] = str(temp_db)

        try:
            init_auth_db(temp_db)

            with TestClient(app) as client:
                reg_token = ""
                reg_user_id = None

                # Test 1: Successful registration
                print("\n[Test 1] Successful registration (POST /api/auth/register)")
                try:
                    resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Alex Rivera",
                            "email": "alex@university.edu",
                            "password": "StudyPassword123",
                        },
                    )
                    assert resp.status_code == 201, f"Expected 201, got {resp.status_code}: {resp.text}"
                    data = resp.json()
                    assert data["token_type"] == "bearer"
                    assert data["access_token"]
                    assert data["expires_at"]
                    assert data["user"]["full_name"] == "Alex Rivera"
                    assert data["user"]["email"] == "alex@university.edu"
                    assert "password" not in data["user"]
                    assert "password_hash" not in data["user"]
                    reg_token = data["access_token"]
                    reg_user_id = data["user"]["id"]
                    print(f"RESULT: PASS -> Registered user id={reg_user_id}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 2: Duplicate email rejection
                print("\n[Test 2] Duplicate email rejection (HTTP 409)")
                try:
                    resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Alex Clone",
                            "email": "alex@university.edu",
                            "password": "AnotherPassword123",
                        },
                    )
                    assert resp.status_code == 409, f"Expected 409, got {resp.status_code}: {resp.text}"
                    print(f"RESULT: PASS -> 409: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 3: Email normalization (trim + lowercase + case-insensitive duplicate guard)
                print("\n[Test 3] Email normalization on register & login")
                try:
                    resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Maya Lin",
                            "email": "  Maya.Lin@Example.EDU  ",
                            "password": "SecurePass2026",
                        },
                    )
                    assert resp.status_code == 201, f"Expected 201, got {resp.status_code}: {resp.text}"
                    assert resp.json()["user"]["email"] == "maya.lin@example.edu"

                    dup_resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Maya Duplicate",
                            "email": "MAYA.LIN@EXAMPLE.EDU",
                            "password": "SecurePass2026",
                        },
                    )
                    assert dup_resp.status_code == 409, f"Expected 409 for case duplicate, got {dup_resp.status_code}"
                    print("RESULT: PASS -> Normalized to 'maya.lin@example.edu' and rejected case duplicate.")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 4: Weak / invalid password rejection
                print("\n[Test 4] Weak & excessive-length password rejection (HTTP 400)")
                try:
                    short_resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Short Pass",
                            "email": "short@example.edu",
                            "password": "1234567",
                        },
                    )
                    assert short_resp.status_code == 400, f"Expected 400 for short password, got {short_resp.status_code}"

                    long_resp = client.post(
                        "/api/auth/register",
                        json={
                            "full_name": "Long Pass",
                            "email": "long@example.edu",
                            "password": "a" * 200,
                        },
                    )
                    assert long_resp.status_code == 400, f"Expected 400 for >128 char password, got {long_resp.status_code}"
                    print("RESULT: PASS -> Rejected <8 and >128 character passwords with HTTP 400.")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 5: Password hash not stored as plain text & raw token not stored in DB
                print("\n[Test 5] Password hashed with scrypt & only SHA-256 token hash stored in DB")
                try:
                    conn = sqlite3.connect(str(temp_db))
                    conn.row_factory = sqlite3.Row
                    try:
                        user_row = conn.execute(
                            "SELECT password_hash FROM users WHERE email = ?;",
                            ("alex@university.edu",),
                        ).fetchone()
                        assert user_row is not None
                        stored_hash = user_row["password_hash"]
                        assert stored_hash != "StudyPassword123"
                        assert "StudyPassword123" not in stored_hash
                        assert stored_hash.startswith("scrypt$16384$8$1$")

                        session_row = conn.execute(
                            "SELECT token_hash FROM auth_sessions WHERE user_id = ?;",
                            (reg_user_id,),
                        ).fetchone()
                        assert session_row is not None
                        assert session_row["token_hash"] != reg_token
                        assert session_row["token_hash"] == hash_token(reg_token)
                    finally:
                        conn.close()
                    print("RESULT: PASS -> Stored scrypt password hash and SHA-256 session token hash.")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 6: Successful login (default 24h & remember_me 7d)
                print("\n[Test 6] Successful login (default 24h and remember_me 7d)")
                login_token = ""
                try:
                    resp_default = client.post(
                        "/api/auth/login",
                        json={
                            "email": "ALEX@UNIVERSITY.EDU",
                            "password": "StudyPassword123",
                            "remember_me": False,
                        },
                    )
                    assert resp_default.status_code == 200, f"Expected 200, got {resp_default.status_code}"
                    default_data = resp_default.json()
                    login_token = default_data["access_token"]
                    assert default_data["user"]["email"] == "alex@university.edu"

                    resp_remember = client.post(
                        "/api/auth/login",
                        json={
                            "email": "alex@university.edu",
                            "password": "StudyPassword123",
                            "remember_me": True,
                        },
                    )
                    assert resp_remember.status_code == 200
                    exp_default = datetime.fromisoformat(default_data["expires_at"])
                    exp_remember = datetime.fromisoformat(resp_remember.json()["expires_at"])
                    assert exp_remember - exp_default > timedelta(days=5), "remember_me should extend expiry to 7 days"
                    print("RESULT: PASS -> Login issued valid 24h default and 7-day remember_me tokens.")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 7: Incorrect password rejection
                print("\n[Test 7] Incorrect password rejection (HTTP 401 generic message)")
                wrong_pw_detail = ""
                try:
                    resp = client.post(
                        "/api/auth/login",
                        json={
                            "email": "alex@university.edu",
                            "password": "WrongPassword999",
                        },
                    )
                    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
                    wrong_pw_detail = resp.json()["detail"]
                    assert wrong_pw_detail == "Invalid email or password."
                    print(f"RESULT: PASS -> 401: {wrong_pw_detail}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 8: Unknown email rejection (same generic message as wrong password)
                print("\n[Test 8] Unknown email rejection (HTTP 401 generic message)")
                try:
                    resp = client.post(
                        "/api/auth/login",
                        json={
                            "email": "nobody@university.edu",
                            "password": "StudyPassword123",
                        },
                    )
                    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
                    assert resp.json()["detail"] == wrong_pw_detail == "Invalid email or password."
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 9: Successful /me with a valid token
                print("\n[Test 9] Successful GET /api/auth/me with valid Bearer token")
                try:
                    resp = client.get(
                        "/api/auth/me",
                        headers={"Authorization": f"Bearer {login_token}"},
                    )
                    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
                    me = resp.json()
                    assert me["email"] == "alex@university.edu"
                    assert me["full_name"] == "Alex Rivera"
                    assert "password_hash" not in me
                    print(f"RESULT: PASS -> Authenticated as {me['full_name']} ({me['email']})")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 10: /me without a token
                print("\n[Test 10] GET /api/auth/me without token rejected (HTTP 401)")
                try:
                    resp = client.get("/api/auth/me")
                    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 11: /me with an invalid token
                print("\n[Test 11] GET /api/auth/me with invalid token rejected (HTTP 401)")
                try:
                    resp = client.get(
                        "/api/auth/me",
                        headers={"Authorization": "Bearer not-a-real-token-value"},
                    )
                    assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 12: Expired session rejection
                print("\n[Test 12] Expired session rejected on GET /api/auth/me (HTTP 401)")
                try:
                    exp_login = client.post(
                        "/api/auth/login",
                        json={"email": "alex@university.edu", "password": "StudyPassword123"},
                    )
                    exp_token = exp_login.json()["access_token"]
                    past_iso = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()

                    conn = sqlite3.connect(str(temp_db))
                    try:
                        conn.execute(
                            "UPDATE auth_sessions SET expires_at = ? WHERE token_hash = ?;",
                            (past_iso, hash_token(exp_token)),
                        )
                        conn.commit()
                    finally:
                        conn.close()

                    resp = client.get(
                        "/api/auth/me",
                        headers={"Authorization": f"Bearer {exp_token}"},
                    )
                    assert resp.status_code == 401, f"Expected 401 for expired session, got {resp.status_code}"
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 13: Revoked session rejection
                print("\n[Test 13] Manually revoked session rejected on GET /api/auth/me (HTTP 401)")
                try:
                    rev_login = client.post(
                        "/api/auth/login",
                        json={"email": "alex@university.edu", "password": "StudyPassword123"},
                    )
                    rev_token = rev_login.json()["access_token"]
                    now_iso = datetime.now(timezone.utc).isoformat()

                    conn = sqlite3.connect(str(temp_db))
                    try:
                        conn.execute(
                            "UPDATE auth_sessions SET revoked_at = ? WHERE token_hash = ?;",
                            (now_iso, hash_token(rev_token)),
                        )
                        conn.commit()
                    finally:
                        conn.close()

                    resp = client.get(
                        "/api/auth/me",
                        headers={"Authorization": f"Bearer {rev_token}"},
                    )
                    assert resp.status_code == 401, f"Expected 401 for revoked session, got {resp.status_code}"
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 14: Successful logout
                print("\n[Test 14] Successful POST /api/auth/logout")
                try:
                    resp = client.post(
                        "/api/auth/logout",
                        headers={"Authorization": f"Bearer {login_token}"},
                    )
                    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
                    assert resp.json()["message"] == "Logged out successfully."
                    print(f"RESULT: PASS -> 200: {resp.json()['message']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

                # Test 15: Logged-out token cannot access /me
                print("\n[Test 15] Logged-out token rejected on GET /api/auth/me (HTTP 401)")
                try:
                    resp = client.get(
                        "/api/auth/me",
                        headers={"Authorization": f"Bearer {login_token}"},
                    )
                    assert resp.status_code == 401, f"Expected 401 after logout, got {resp.status_code}"
                    print(f"RESULT: PASS -> 401: {resp.json()['detail']}")
                    passed += 1
                except Exception as exc:
                    print(f"RESULT: FAIL ({exc})")

            # Test 16: Database persistence across separate TestClient / SQLite connections
            print("\n[Test 16] Database persistence across fresh connections and app lifecycles")
            try:
                with TestClient(app) as fresh_client:
                    me_resp = fresh_client.get(
                        "/api/auth/me",
                        headers={"Authorization": f"Bearer {reg_token}"},
                    )
                    assert me_resp.status_code == 200, f"Expected 200 with persisted token, got {me_resp.status_code}"
                    assert me_resp.json()["email"] == "alex@university.edu"

                    login_resp = fresh_client.post(
                        "/api/auth/login",
                        json={"email": "maya.lin@example.edu", "password": "SecurePass2026"},
                    )
                    assert login_resp.status_code == 200, f"Expected 200 for persisted user login, got {login_resp.status_code}"
                print("RESULT: PASS -> Persisted users and active sessions verified across fresh connections.")
                passed += 1
            except Exception as exc:
                print(f"RESULT: FAIL ({exc})")

        finally:
            if previous_db_env is None:
                os.environ.pop(DB_PATH_ENV_VAR, None)
            else:
                os.environ[DB_PATH_ENV_VAR] = previous_db_env

    print("\n" + "=" * 65)
    print(f"SUMMARY: {passed}/{total} tests passed.")
    print("=" * 65)

    if passed != total:
        raise SystemExit(1)


if __name__ == "__main__":
    run_tests()
