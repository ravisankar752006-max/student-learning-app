r"""
Day 2 Verification Script: Tests TF, IDF, and TF-IDF word importance calculations
using Phase 2 and Day 1 outputs.

Run from the project root:
    backend\venv\Scripts\python.exe backend\test_word_importance.py
"""

import math
from pathlib import Path

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text
from app.services.sentence_processor import analyze_sentences
from app.services.word_importance import (
    calculate_tf,
    calculate_idf,
    calculate_word_importance,
)


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"


def run_tests() -> None:
    """Execute all 5 Day 2 TF-IDF test cases."""
    passed = 0
    total = 7

    print("=" * 65)
    print("DAY 2: TF-IDF WORD IMPORTANCE TEST SUITE")
    print("=" * 65)

    # Test 1: Controlled 3-sentence math verification (full float precision)
    print("\n[Test 1] Exact TF, IDF, and TF-IDF math verification")
    try:
        sample_analyzed = [
            {"index": 0, "sentence": "Plants absorb sunlight.", "tokens": ["plants", "absorb", "sunlight"]},
            {"index": 1, "sentence": "Plants need water.", "tokens": ["plants", "need", "water"]},
            {
                "index": 2,
                "sentence": "Chlorophyll absorbs light energy.",
                "tokens": ["chlorophyll", "absorbs", "light", "energy"],
            },
        ]

        tf_s0 = calculate_tf(sample_analyzed[0]["tokens"])
        assert math.isclose(tf_s0["plants"], 1.0 / 3.0, rel_tol=1e-12)

        idf_scores = calculate_idf(sample_analyzed)
        expected_idf_plants = math.log((3 + 1) / (2 + 1)) + 1.0
        expected_idf_chlorophyll = math.log((3 + 1) / (1 + 1)) + 1.0
        assert math.isclose(idf_scores["plants"], expected_idf_plants, rel_tol=1e-12)
        assert math.isclose(idf_scores["chlorophyll"], expected_idf_chlorophyll, rel_tol=1e-12)

        result = calculate_word_importance(sample_analyzed)
        s0_scores = result["sentence_tfidf"][0]["tfidf_scores"]
        assert math.isclose(s0_scores["plants"], (1.0 / 3.0) * expected_idf_plants, rel_tol=1e-12)
        assert result["total_sentences"] == 3

        print("RESULT: PASS")
        print(f"  IDF('plants'):      {idf_scores['plants']:.4f} (raw={idf_scores['plants']})")
        print(f"  IDF('chlorophyll'): {idf_scores['chlorophyll']:.4f} (raw={idf_scores['chlorophyll']})")
        print(f"  TF-IDF('plants' in S0): {s0_scores['plants']:.4f}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: Structured TXT pipeline (Phase 2 -> Day 1 -> Day 2)
    print("\n[Test 2] Structured TXT -> TF-IDF word importance")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        clean_txt = preprocess_text(raw_txt)
        analyzed_txt = analyze_sentences(clean_txt)
        txt_result = calculate_word_importance(analyzed_txt)

        assert txt_result["total_sentences"] == len(analyzed_txt)
        assert len(txt_result["word_scores"]) > 0
        print("RESULT: PASS")
        print("  Top 8 important words (rounded for display):")
        for word, score in txt_result["word_scores"][:8]:
            print(f"    - {word}: {score:.4f}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: Multi-page PDF pipeline (Phase 2 -> Day 1 -> Day 2)
    print("\n[Test 3] Multi-page PDF -> TF-IDF word importance")
    try:
        raw_pdf = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        clean_pdf = preprocess_text(raw_pdf)
        analyzed_pdf = analyze_sentences(clean_pdf)
        pdf_result = calculate_word_importance(analyzed_pdf)

        assert pdf_result["total_sentences"] == len(analyzed_pdf)
        assert len(pdf_result["word_scores"]) > 0
        print("RESULT: PASS")
        print("  Top 8 important words (rounded for display):")
        for word, score in pdf_result["word_scores"][:8]:
            print(f"    - {word}: {score:.4f}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 4: Individual empty-token sentence handled safely
    print("\n[Test 4] Individual empty-token sentence safety")
    try:
        mixed_sentences = [
            {"index": 0, "sentence": "---", "tokens": []},
            {"index": 1, "sentence": "Photosynthesis produces glucose.", "tokens": ["photosynthesis", "produces", "glucose"]},
        ]
        mixed_result = calculate_word_importance(mixed_sentences)
        assert mixed_result["sentence_tfidf"][0]["tfidf_scores"] == {}
        assert "photosynthesis" in mixed_result["sentence_tfidf"][1]["tfidf_scores"]
        print("RESULT: PASS -> Empty-token sentence returned {} without division by zero.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 5: Empty input and all-empty-token sentences raise ValueError
    print("\n[Test 5] Empty list & all-empty-token validation")
    try:
        try:
            calculate_word_importance([])
            raise AssertionError("Expected ValueError for empty sentence list")
        except ValueError as err_empty_list:
            msg1 = str(err_empty_list)

        try:
            calculate_word_importance([{"index": 0, "sentence": "...", "tokens": []}])
            raise AssertionError("Expected ValueError when all sentences have no tokens")
        except ValueError as err_no_tokens:
            msg2 = str(err_no_tokens)

        print(f"RESULT: PASS")
        print(f"  Empty list error:      {msg1}")
        print(f"  All-empty-token error: {msg2}")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 6: Stop-word filtering preserves negations, meaningful terms & abbreviations
    print("\n[Test 6] Stop-word filtering, negations, terms & original-token immutability")
    try:
        original_tokens_s0 = ["a", "computer", "network", "is", "not", "without", "two", "more", "tcp", "ip", "nodes"]
        original_tokens_s1 = ["dns", "and", "http", "are", "between", "lan", "man", "wan", "servers"]
        sample_data = [
            {"index": 0, "sentence": "A computer network is not without two more TCP/IP nodes.", "tokens": list(original_tokens_s0)},
            {"index": 1, "sentence": "DNS and HTTP are between LAN, MAN, WAN servers.", "tokens": list(original_tokens_s1)},
        ]

        res = calculate_word_importance(sample_data)
        s0_tfidf = res["sentence_tfidf"][0]["tfidf_scores"]
        s1_tfidf = res["sentence_tfidf"][1]["tfidf_scores"]

        # Common stop words excluded
        for stop_word in ("a", "is", "and", "are"):
            assert stop_word not in s0_tfidf and stop_word not in s1_tfidf, f"Stop word leaked: {stop_word}"

        # Negations, meaningful terms, and technical abbreviations preserved
        for kept_s0 in ("computer", "network", "not", "without", "two", "more", "tcp", "ip", "nodes"):
            assert kept_s0 in s0_tfidf, f"Expected word missing from S0: {kept_s0}"
        for kept_s1 in ("dns", "http", "between", "lan", "man", "wan", "servers"):
            assert kept_s1 in s1_tfidf, f"Expected word missing from S1: {kept_s1}"

        # Original analyzed sentence tokens remain completely unchanged
        assert sample_data[0]["tokens"] == original_tokens_s0
        assert sample_data[1]["tokens"] == original_tokens_s1

        print("RESULT: PASS -> Stop words excluded; negations, terms, abbreviations & original tokens preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 7: Sentence with only stop words handled safely without ZeroDivisionError
    print("\n[Test 7] Stop-word-only sentence handled safely")
    try:
        stop_only_data = [
            {"index": 0, "sentence": "It is in the.", "tokens": ["it", "is", "in", "the"]},
            {"index": 1, "sentence": "HTTPS encrypts web traffic.", "tokens": ["https", "encrypts", "web", "traffic"]},
        ]
        res = calculate_word_importance(stop_only_data)
        assert res["sentence_tfidf"][0]["tfidf_scores"] == {}
        assert "https" in res["sentence_tfidf"][1]["tfidf_scores"]
        print("RESULT: PASS -> Stop-word-only sentence returned {} safely.")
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
