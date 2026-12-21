"""End-to-end tests for the Interactive Learning Studio API (/api/studio/*)."""

from pathlib import Path
import sys

from fastapi.testclient import TestClient

from app.main import app

ROOT_DIR = Path(__file__).resolve().parent.parent
DBMS_TXT = ROOT_DIR / "sample_dbms_notes.txt"
OS_PDF = ROOT_DIR / "sample_operating_systems_notes.pdf"

client = TestClient(app)


def _create_dbms_session() -> dict:
    with DBMS_TXT.open("rb") as fh:
        res = client.post(
            "/api/studio/sessions",
            files={"file": ("sample_dbms_notes.txt", fh, "text/plain")},
        )
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    return res.json()


def test_create_session_txt() -> None:
    data = _create_dbms_session()
    assert data["session_id"].startswith("sess_")
    assert data["filename"] == "sample_dbms_notes.txt"
    assert data["file_type"] == "txt"
    assert data["total_sentences"] > 10
    assert len(data["key_topics"]) >= 1
    assert len(data["messages"]) == 1
    assert data["messages"][0]["type"] == "system"


def test_create_session_pdf() -> None:
    with OS_PDF.open("rb") as fh:
        res = client.post(
            "/api/studio/sessions",
            files={"file": ("sample_operating_systems_notes.pdf", fh, "application/pdf")},
        )
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert data["file_type"] == "pdf"
    assert data["total_sentences"] > 0


def test_reject_unsupported_file_and_unknown_session() -> None:
    res = client.post(
        "/api/studio/sessions",
        files={"file": ("notes.docx", b"hello", "application/octet-stream")},
    )
    assert res.status_code == 400

    res_404 = client.get("/api/studio/sessions/sess_nonexistent")
    assert res_404.status_code == 404


def test_grounded_qa_and_out_of_scope() -> None:
    session = _create_dbms_session()
    sid = session["session_id"]

    # Grounded question about DBMS / SQL / ACID
    res = client.post(
        f"/api/studio/sessions/{sid}/ask",
        json={"question": "What does SQL stand for?"},
    )
    assert res.status_code == 200, res.text
    qa = res.json()
    assert qa["found_in_notes"] is True
    assert "Structured Query Language" in qa["answer"]
    assert len(qa["supporting_sentences"]) >= 1
    assert qa["user_message"]["type"] == "user_question"
    assert qa["assistant_message"]["type"] == "assistant_explanation"

    # Out-of-scope question not in DBMS notes
    res_oos = client.post(
        f"/api/studio/sessions/{sid}/ask",
        json={"question": "Explain quantum entanglement in superconductors."},
    )
    assert res_oos.status_code == 200, res_oos.text
    oos = res_oos.json()
    assert oos["found_in_notes"] is False
    assert oos["supporting_sentences"] == []


def test_quiz_generation_grading_and_timeline_persistence() -> None:
    session = _create_dbms_session()
    sid = session["session_id"]

    # Generate 5-question quiz
    quiz_res = client.post(
        f"/api/studio/sessions/{sid}/quiz",
        json={"num_questions": 5},
    )
    assert quiz_res.status_code == 200, quiz_res.text
    quiz = quiz_res.json()
    assert quiz["quiz_id"].startswith("quiz_")
    questions = quiz["questions"]
    assert 3 <= len(questions) <= 5

    # Verify public payload never leaks correct_index and has unique options
    for q in questions:
        assert "correct_index" not in q
        assert len(q["options"]) >= 3
        assert len(set(opt.lower() for opt in q["options"])) == len(q["options"])

    # Submit answers (pick index 0 for every question)
    answers = {q["id"]: 0 for q in questions}
    submit_res = client.post(
        f"/api/studio/sessions/{sid}/quiz/{quiz['quiz_id']}/submit",
        json={"answers": answers},
    )
    assert submit_res.status_code == 200, submit_res.text
    graded = submit_res.json()
    assert graded["total"] == len(questions)
    assert 0 <= graded["score"] <= graded["total"]
    assert 0 <= graded["percentage"] <= 100
    assert len(graded["results"]) == len(questions)
    for item in graded["results"]:
        assert item["explanation"]
        assert item["correct_option"]

    # Verify full conversation timeline is persisted in GET /sessions/{sid}
    get_res = client.get(f"/api/studio/sessions/{sid}")
    assert get_res.status_code == 200
    types = [m["type"] for m in get_res.json()["messages"]]
    assert types == ["system", "quiz_block", "quiz_result"]


def run_all() -> None:
    tests = [
        test_create_session_txt,
        test_create_session_pdf,
        test_reject_unsupported_file_and_unknown_session,
        test_grounded_qa_and_out_of_scope,
        test_quiz_generation_grading_and_timeline_persistence,
    ]
    for fn in tests:
        fn()
        print(f"PASS: {fn.__name__}")
    print(f"\nAll {len(tests)}/{len(tests)} Interactive Learning Studio tests passed!")


if __name__ == "__main__":
    try:
        run_all()
    except AssertionError as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        sys.exit(1)
