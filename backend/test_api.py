r"""
FastAPI Integration Verification Script: Tests all 6 API scenarios using TestClient.

Run from the project root:
    backend\venv\Scripts\python.exe backend\test_api.py
"""

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import MAX_FILE_SIZE_BYTES, app


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"

client = TestClient(app)


def run_tests() -> None:
    """Execute all 6 FastAPI endpoint tests."""
    passed = 0
    total = 6

    print("=" * 65)
    print("FASTAPI INTEGRATION TEST SUITE")
    print("=" * 65)

    # Test 1: GET /health
    print("\n[Test 1] GET /health")
    try:
        response = client.get("/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert data["status"] == "ok"
        assert "service" in data
        print(f"RESULT: PASS -> {json.dumps(data)}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: POST /api/summarize with TXT file
    print("\n[Test 2] POST /api/summarize with TXT file")
    try:
        txt_path = SAMPLE_DIR / "sample_study_notes.txt"
        with txt_path.open("rb") as f:
            response = client.post(
                "/api/summarize",
                files={"file": ("sample_study_notes.txt", f, "text/plain")},
            )

        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["filename"] == "sample_study_notes.txt"
        assert data["file_type"] == "txt"
        assert data["short_sentence_count"] < data["detailed_sentence_count"]
        assert data["short_summary"]
        assert data["detailed_summary"]

        print("RESULT: PASS")
        print("--- Actual TXT API JSON Response ---")
        print(json.dumps(data, indent=2))
        print("------------------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: POST /api/summarize with PDF file
    print("\n[Test 3] POST /api/summarize with PDF file")
    try:
        pdf_path = SAMPLE_DIR / "multi_page_notes.pdf"
        with pdf_path.open("rb") as f:
            response = client.post(
                "/api/summarize",
                files={"file": ("multi_page_notes.pdf", f, "application/pdf")},
            )

        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data["filename"] == "multi_page_notes.pdf"
        assert data["file_type"] == "pdf"
        assert data["short_sentence_count"] < data["detailed_sentence_count"]
        assert data["short_summary"]
        assert data["detailed_summary"]

        print("RESULT: PASS")
        print("--- Actual PDF API JSON Response ---")
        print(json.dumps(data, indent=2))
        print("------------------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 4: Invalid file extension
    print("\n[Test 4] Invalid file extension (.docx rejected with 400)")
    try:
        response = client.post(
            "/api/summarize",
            files={"file": ("lecture_notes.docx", b"fake docx bytes", "application/octet-stream")},
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print(f"RESULT: PASS -> {response.status_code}: {response.json()['detail']}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 5: Oversized file (> 10 MB)
    print("\n[Test 5] Oversized file (> 10 MB rejected with 413)")
    try:
        oversized_bytes = b"a" * (MAX_FILE_SIZE_BYTES + 1)
        response = client.post(
            "/api/summarize",
            files={"file": ("huge_notes.txt", oversized_bytes, "text/plain")},
        )
        assert response.status_code == 413, f"Expected 413, got {response.status_code}"
        print(f"RESULT: PASS -> {response.status_code}: {response.json()['detail']}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 6: Invalid / empty content (0-byte, empty TXT, invalid PDF, image-only PDF)
    print("\n[Test 6] Invalid & empty content rejected with 400")
    try:
        # 6a. 0-byte file
        res_zero = client.post(
            "/api/summarize",
            files={"file": ("zero.txt", b"", "text/plain")},
        )
        assert res_zero.status_code == 400, f"Expected 400 for 0-byte, got {res_zero.status_code}"

        # 6b. Whitespace-only TXT
        with (SAMPLE_DIR / "empty_notes.txt").open("rb") as f:
            res_empty_txt = client.post(
                "/api/summarize",
                files={"file": ("empty_notes.txt", f, "text/plain")},
            )
        assert res_empty_txt.status_code == 400, f"Expected 400 for empty TXT, got {res_empty_txt.status_code}"

        # 6c. Corrupted/invalid PDF
        with (SAMPLE_DIR / "invalid_file.pdf").open("rb") as f:
            res_bad_pdf = client.post(
                "/api/summarize",
                files={"file": ("invalid_file.pdf", f, "application/pdf")},
            )
        assert res_bad_pdf.status_code == 400, f"Expected 400 for invalid PDF, got {res_bad_pdf.status_code}"

        # 6d. PDF with no extractable text
        with (SAMPLE_DIR / "no_text_pdf.pdf").open("rb") as f:
            res_no_text = client.post(
                "/api/summarize",
                files={"file": ("no_text_pdf.pdf", f, "application/pdf")},
            )
        assert res_no_text.status_code == 400, f"Expected 400 for no-text PDF, got {res_no_text.status_code}"

        print("RESULT: PASS")
        print(f"  0-byte TXT:  400 -> {res_zero.json()['detail']}")
        print(f"  Empty TXT:   400 -> {res_empty_txt.json()['detail']}")
        print(f"  Invalid PDF: 400 -> {res_bad_pdf.json()['detail']}")
        print(f"  No-text PDF: 400 -> {res_no_text.json()['detail']}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    print("\n" + "=" * 65)
    print(f"SUMMARY: {passed}/{total} tests passed.")
    print("=" * 65)

    if passed != total:
        raise SystemExit(1)


if __name__ == "__main__":
    run_tests()
