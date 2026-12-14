r"""
Day 1 Verification Script: Tests sentence tokenization, word tokenization,
and text normalization using Phase 2 extraction and preprocessing outputs.

Run from the project root:
    .\backend\venv\Scripts\python.exe .\backend\test_sentence_processor.py
"""

from pathlib import Path

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text
from app.services.sentence_processor import (
    split_into_sentences,
    tokenize_and_normalize_words,
    analyze_sentences,
)


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"


def run_tests() -> None:
    """Execute all 5 Day 1 NLP sentence-processing test cases."""
    passed = 0
    total = 8

    print("=" * 65)
    print("DAY 1: NLP SENTENCE PROCESSING TEST SUITE")
    print("=" * 65)

    # Test 1: Multi-page PDF -> Phase 2 -> Day 1 sentence analysis
    print("\n[Test 1] Multi-page PDF -> Preprocess -> Sentence & Word Analysis")
    try:
        raw_pdf = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        clean_pdf = preprocess_text(raw_pdf)
        analyzed_pdf = analyze_sentences(clean_pdf)

        assert len(analyzed_pdf) == 9, f"Expected 9 items, got {len(analyzed_pdf)}"
        assert analyzed_pdf[0]["sentence"] == "Page 1: Computer Networks Basics"
        assert analyzed_pdf[-1]["sentence"] == (
            "Every device on a network uses an IP address for communication."
        )
        print("RESULT: PASS")
        for item in analyzed_pdf:
            print(f"  [{item['index']}] {item['sentence']}")
            print(f"      tokens: {item['tokens']}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: Structured TXT -> Phase 2 -> Day 1 sentence analysis
    print("\n[Test 2] Structured TXT -> Preprocess -> Sentence & Word Analysis")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        clean_txt = preprocess_text(raw_txt)
        analyzed_txt = analyze_sentences(clean_txt)

        assert len(analyzed_txt) == 9, f"Expected 9 items, got {len(analyzed_txt)}"
        assert "h2o" in analyzed_txt[4]["tokens"]
        assert "co2" in analyzed_txt[5]["tokens"]
        print("RESULT: PASS")
        for item in analyzed_txt:
            print(f"  [{item['index']}] {item['sentence']}")
            print(f"      tokens: {item['tokens']}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: Abbreviations & decimal numbers should not cause false splits
    print("\n[Test 3] Abbreviations & decimal numbers protection")
    try:
        sample = (
            "Dr. Rao measured a pH of 7.4, e.g., in pure water. "
            "Plants need sunlight!"
        )
        sentences = split_into_sentences(sample)
        assert len(sentences) == 2, f"Expected 2 sentences, got {len(sentences)}: {sentences}"
        assert sentences[0] == "Dr. Rao measured a pH of 7.4, e.g., in pure water."
        assert sentences[1] == "Plants need sunlight!"
        print(f"RESULT: PASS -> Split cleanly into {len(sentences)} sentences:")
        for i, s in enumerate(sentences):
            print(f"  [{i}] {s}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 4: Mixed punctuation (., ?, !) and word normalization
    print("\n[Test 4] Mixed punctuation (., ?, !) & word normalization")
    try:
        sample = "What is TCP/IP? It routes data! Study it carefully."
        sentences = split_into_sentences(sample)
        assert len(sentences) == 3, f"Expected 3 sentences, got {len(sentences)}"
        tokens = tokenize_and_normalize_words(sentences[0])
        assert tokens == ["what", "is", "tcp", "ip"], f"Unexpected tokens: {tokens}"
        print("RESULT: PASS")
        print(f"  Sentences: {sentences}")
        print(f"  Tokens for [0]: {tokens}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 5: Empty / whitespace input raises ValueError
    print("\n[Test 5] Empty / whitespace input validation")
    try:
        split_into_sentences("   \n\n  ")
        print("RESULT: FAIL (Expected ValueError for empty input)")
    except ValueError as exc:
        print(f"RESULT: PASS -> Caught expected error: {exc}")
        passed += 1

    # Test 6: Broken PDF line wraps, paragraph boundaries, headings, and bullets
    print("\n[Test 6] Mid-sentence wraps, paragraphs, headings & bullets")
    try:
        raw_wrapped = (
            "1.\n"
            "Transport Layer Protocols\n"
            "TCP helps provide reliable,\n"
            "ordered delivery of data. Does it check errors? Yes!\n\n"
            "2. Local Networks\n"
            "Devices connect inside an\n"
            "office, or college building.\n\n"
            "Key Points:\n"
            "- Supports wired and\n"
            "wireless links\n"
            "- Shares printers"
        )
        cleaned = preprocess_text(raw_wrapped)
        sentences = split_into_sentences(cleaned)
        expected_sentences = [
            "1. Transport Layer Protocols",
            "TCP helps provide reliable, ordered delivery of data.",
            "Does it check errors?",
            "Yes!",
            "2. Local Networks",
            "Devices connect inside an office, or college building.",
            "Key Points:",
            "- Supports wired and wireless links",
            "- Shares printers",
        ]
        assert sentences == expected_sentences, f"Got: {sentences}"
        print("RESULT: PASS")
        for idx, s in enumerate(sentences):
            print(f"  [{idx}] {s}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 7: Standalone numbered lines never become independent sentences
    print("\n[Test 7] Standalone numbered lines ignored / attached safely")
    try:
        direct_sentences = split_into_sentences("1.\n2.\nTCP routes packets.\n3.")
        assert direct_sentences == ["TCP routes packets."], f"Got: {direct_sentences}"

        try:
            split_into_sentences("1.\n2.\n3.")
            raise AssertionError("Expected ValueError when only standalone numbers exist")
        except ValueError:
            pass

        print("RESULT: PASS -> Standalone numbers excluded cleanly.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 8: Quotation-aware sentence splitting without breaking dialogue or inline quotes
    print("\n[Test 8] Quotation-aware sentence boundaries (straight/curly quotes, dialogue & inline quotes)")
    try:
        s1 = split_into_sentences(
            '"To be, or not to be, that is the question." Internal conflict occurs when a character struggles.'
        )
        assert s1 == [
            '"To be, or not to be, that is the question."',
            "Internal conflict occurs when a character struggles.",
        ], f"Got: {s1}"

        s2 = split_into_sentences('"Where are you?" "I am here!" She replied calmly.')
        assert s2 == ['"Where are you?"', '"I am here!"', "She replied calmly."], f"Got: {s2}"

        s3 = split_into_sentences('\u201cFirst quote.\u201d \u201cSecond quote.\u201d')
        assert s3 == ['\u201cFirst quote.\u201d', '\u201cSecond quote.\u201d'], f"Got: {s3}"

        s4 = split_into_sentences('"Stop!" said the guard.')
        assert s4 == ['"Stop!" said the guard.'], f"Dialogue attribution split unexpectedly: {s4}"

        s5 = split_into_sentences(
            'Shakespeare uses the line "All the world\'s a stage" to illustrate human life.'
        )
        assert s5 == [
            'Shakespeare uses the line "All the world\'s a stage" to illustrate human life.'
        ], f"Inline quotation split unexpectedly: {s5}"

        s6 = split_into_sentences("He noted (see Fig. 1) that gravity pulls downward.")
        assert s6 == ["He noted (see Fig. 1) that gravity pulls downward."], f"Abbreviation split: {s6}"

        print("RESULT: PASS -> Standalone quotes split cleanly; dialogue, inline quotes & abbreviations intact.")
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
