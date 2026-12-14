"""
Phase 2 Verification Script: Tests PDF extraction, TXT extraction, and preprocessing.

Run from the `backend` folder:
    python test_extraction.py
"""

from pathlib import Path
import pymupdf  # Used here only to generate sample test PDFs automatically

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"


def create_sample_pdfs() -> None:
    """Create sample PDF files in sample_notes/ for testing."""
    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Multi-page PDF with study notes and extra spacing to test preprocessing
    multi_page_path = SAMPLE_DIR / "multi_page_notes.pdf"
    with pymupdf.open() as doc:
        page1 = doc.new_page()
        page1.insert_text(
            (72, 72),
            "Page 1: Computer Networks Basics\n\n"
            "A computer network   connects   two or more devices to share data.\n\n\n\n"
            "Common network types include LAN (Local Area Network) and WAN (Wide Area Network).",
        )

        page2 = doc.new_page()
        page2.insert_text(
            (72, 72),
            "Page 2: The TCP/IP Model\n\n"
            "TCP/IP has four main layers: Application, Transport, Internet, and Network Access.\n"
            "HTTP and HTTPS operate at the Application layer.",
        )

        page3 = doc.new_page()
        page3.insert_text(
            (72, 72),
            "Page 3: DNS and IP Addressing\n\n"
            "DNS translates human-friendly domain names into IP addresses.\n"
            "Every device on a network uses an IP address for communication.",
        )
        doc.save(multi_page_path)

    # 2. PDF with a valid page containing only a drawn shape (no extractable text)
    no_text_path = SAMPLE_DIR / "no_text_pdf.pdf"
    with pymupdf.open() as doc:
        page = doc.new_page()
        page.draw_rect(pymupdf.Rect(100, 100, 300, 200), color=(0, 0, 1), width=2)
        doc.save(no_text_path)


def run_tests() -> None:
    """Execute all 5 Phase 2 test cases and display the results."""
    create_sample_pdfs()
    passed = 0
    total = 7

    print("=" * 60)
    print("PHASE 2: EXTRACTION & PREPROCESSING TEST SUITE")
    print("=" * 60)

    # Test 1: Multi-page PDF extraction + preprocessing
    print("\n[Test 1] Multi-page PDF extraction & preprocessing")
    try:
        raw_pdf_text = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        clean_pdf_text = preprocess_text(raw_pdf_text)
        assert "Page 1: Computer Networks Basics" in clean_pdf_text
        assert "Page 2: The TCP/IP Model" in clean_pdf_text
        assert "Page 3: DNS and IP Addressing" in clean_pdf_text
        assert clean_pdf_text.index("Page 1:") < clean_pdf_text.index("Page 2:") < clean_pdf_text.index("Page 3:")
        assert "\n\n\n" not in clean_pdf_text
        print("RESULT: PASS")
        print("--- Extracted & Preprocessed PDF Text ---")
        print(clean_pdf_text)
        print("------------------------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: Normal TXT extraction + preprocessing
    print("\n[Test 2] Normal TXT extraction & preprocessing")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        clean_txt = preprocess_text(raw_txt)
        assert "Chapter 1: Introduction to Photosynthesis" in clean_txt
        assert "   " not in clean_txt
        assert "\n\n\n" not in clean_txt
        print("RESULT: PASS")
        print("--- Extracted & Preprocessed TXT Text ---")
        print(clean_txt)
        print("------------------------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: Empty TXT file
    print("\n[Test 3] Empty TXT file handling")
    try:
        extract_text_from_txt(str(SAMPLE_DIR / "empty_notes.txt"))
        print("RESULT: FAIL (Expected ValueError for empty TXT file)")
    except ValueError as exc:
        print(f"RESULT: PASS -> Caught expected error: {exc}")
        passed += 1

    # Test 4: Invalid/corrupted PDF file
    print("\n[Test 4] Invalid PDF file handling")
    try:
        extract_text_from_pdf(str(SAMPLE_DIR / "invalid_file.pdf"))
        print("RESULT: FAIL (Expected ValueError for invalid PDF file)")
    except ValueError as exc:
        print(f"RESULT: PASS -> Caught expected error: {exc}")
        passed += 1

    # Test 5: PDF with no extractable text
    print("\n[Test 5] PDF with no extractable text handling")
    try:
        extract_text_from_pdf(str(SAMPLE_DIR / "no_text_pdf.pdf"))
        print("RESULT: FAIL (Expected ValueError for PDF with no extractable text)")
    except ValueError as exc:
        print(f"RESULT: PASS -> Caught expected error: {exc}")
        passed += 1

    # Test 6: PDF visual line-wrap reconstruction & structure preservation
    print("\n[Test 6] PDF line-wrap reconstruction, paragraphs, headings & bullets")
    try:
        messy_pdf_text = (
            "1.\n"
            "Transport Layer\n"
            "TCP helps provide reliable,\n"
            "ordered delivery of data.\n\n"
            "2. Network Basics\n"
            "A network connects devices in an\n"
            "office, or college building.\n\n"
            "Key Features:\n"
            "- Fast routing of packets across\n"
            "local networks\n"
            "- Error checking!\n"
            "3."
        )
        cleaned = preprocess_text(messy_pdf_text)
        expected = (
            "1. Transport Layer\n"
            "TCP helps provide reliable, ordered delivery of data.\n\n"
            "2. Network Basics\n"
            "A network connects devices in an office, or college building.\n\n"
            "Key Features:\n"
            "- Fast routing of packets across local networks\n"
            "- Error checking!"
        )
        assert cleaned == expected, f"Unexpected cleaned output:\n{cleaned}"
        print("RESULT: PASS")
        print("--- Reconstructed Preprocessed Text ---")
        print(cleaned)
        print("---------------------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 7: Quotation-aware line-wrap reconstruction, dialogue attributions & abbreviations
    print("\n[Test 7] Quotation-aware line breaks, dialogue attributions & normal wraps")
    try:
        quoted_raw = (
            '"To be, or not to be, that is the question."\n'
            "Internal conflict occurs when a character struggles between opposing choices.\n"
            "\u201cAll the world\u2019s a stage.\u201d\n"
            "Shakespeare uses this metaphor to describe life.\n"
            '"Stop!"\n'
            "said the guard.\n"
            "(Check the diagram!)\n"
            "Next section explains the cycle.\n"
            "[Is this valid?]\n"
            "Verify the inputs carefully.\n"
            'The author wrote "all the world\'s\n'
            'a stage" in Act II.\n'
            "Common tools include (e.g.\n"
            "compilers) in software engineering."
        )
        cleaned_quoted = preprocess_text(quoted_raw)
        expected_quoted = (
            '"To be, or not to be, that is the question."\n'
            "Internal conflict occurs when a character struggles between opposing choices.\n"
            "\u201cAll the world\u2019s a stage.\u201d\n"
            "Shakespeare uses this metaphor to describe life.\n"
            '"Stop!" said the guard.\n'
            "(Check the diagram!)\n"
            "Next section explains the cycle.\n"
            "[Is this valid?]\n"
            "Verify the inputs carefully.\n"
            'The author wrote "all the world\'s a stage" in Act II.\n'
            "Common tools include (e.g. compilers) in software engineering."
        )
        assert cleaned_quoted == expected_quoted, f"Unexpected preprocessed output:\n{cleaned_quoted}"
        print("RESULT: PASS -> Standalone quotes separated; dialogue attributions, wraps & abbreviations preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    print("\n" + "=" * 60)
    print(f"SUMMARY: {passed}/{total} tests passed.")
    print("=" * 60)

    if passed != total:
        raise SystemExit(1)


if __name__ == "__main__":
    run_tests()
