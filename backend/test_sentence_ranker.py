r"""
Day 3 Verification Script: Tests TF-IDF sentence scoring, ranking,
and original order restoration using Phase 2, Day 1, and Day 2 outputs.

Run from the project root:
    backend\venv\Scripts\python.exe backend\test_sentence_ranker.py
"""

import math
from pathlib import Path

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text
from app.services.sentence_processor import analyze_sentences
from app.services.word_importance import calculate_word_importance
from app.services.sentence_ranker import (
    score_sentence,
    rank_sentences,
    sort_sentences_by_original_order,
)


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"


def run_tests() -> None:
    """Execute all 5 Day 3 sentence scoring and ranking test cases."""
    passed = 0
    total = 5

    print("=" * 65)
    print("DAY 3: SENTENCE SCORING & RANKING TEST SUITE")
    print("=" * 65)

    # Test 1: Exact score_sentence math & descending rank verification
    print("\n[Test 1] Exact sentence scoring & ranking math check")
    try:
        mock_word_importance = {
            "sentence_tfidf": [
                {"index": 0, "sentence": "Low score sentence.", "tfidf_scores": {"a": 0.25, "b": 0.25}},
                {"index": 1, "sentence": "High score sentence.", "tfidf_scores": {"x": 1.123456789, "y": 0.5}},
                {"index": 2, "sentence": "Medium score sentence.", "tfidf_scores": {"m": 0.9}},
            ]
        }

        exact_high = score_sentence(mock_word_importance["sentence_tfidf"][1]["tfidf_scores"])
        assert math.isclose(exact_high, 1.623456789, rel_tol=1e-12)

        ranked = rank_sentences(mock_word_importance)
        assert [item["index"] for item in ranked] == [1, 2, 0]
        assert [item["rank"] for item in ranked] == [1, 2, 3]
        assert math.isclose(ranked[0]["score"], 1.623456789, rel_tol=1e-12)

        print("RESULT: PASS")
        for item in ranked:
            print(
                f"  Rank {item['rank']} [index {item['index']}] "
                f"score={item['score']:.4f} | {item['sentence']}"
            )
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: Deterministic tie-breaking by original index & empty TF-IDF handling
    print("\n[Test 2] Tie-breaking by index & empty TF-IDF score = 0.0")
    try:
        assert score_sentence({}) == 0.0

        tied_input = {
            "sentence_tfidf": [
                {"index": 0, "sentence": "Empty line.", "tfidf_scores": {}},
                {"index": 1, "sentence": "First tied sentence.", "tfidf_scores": {"alpha": 0.8}},
                {"index": 2, "sentence": "Second tied sentence.", "tfidf_scores": {"beta": 0.8}},
            ]
        }
        ranked_tied = rank_sentences(tied_input)
        assert [item["index"] for item in ranked_tied] == [1, 2, 0]
        assert ranked_tied[2]["score"] == 0.0

        print("RESULT: PASS")
        for item in ranked_tied:
            print(
                f"  Rank {item['rank']} [index {item['index']}] "
                f"score={item['score']:.4f} | {item['sentence']}"
            )
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: Original order restoration using index
    print("\n[Test 3] Restore original sentence order using index")
    try:
        out_of_order_subset = [
            {"rank": 1, "index": 5, "sentence": "Fifth sentence.", "score": 2.1},
            {"rank": 2, "index": 1, "sentence": "First sentence.", "score": 1.9},
            {"rank": 3, "index": 3, "sentence": "Third sentence.", "score": 1.7},
        ]
        restored = sort_sentences_by_original_order(out_of_order_subset)
        assert [item["index"] for item in restored] == [1, 3, 5]
        assert sort_sentences_by_original_order([]) == []

        print("RESULT: PASS -> Restored order:", [item["index"] for item in restored])
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 4: Full pipeline (Phase 2 -> Day 1 -> Day 2 -> Day 3) on TXT and PDF
    print("\n[Test 4] Full pipeline on TXT and multi-page PDF study notes")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        clean_txt = preprocess_text(raw_txt)
        analyzed_txt = analyze_sentences(clean_txt)
        importance_txt = calculate_word_importance(analyzed_txt)
        ranked_txt = rank_sentences(importance_txt)

        assert len(ranked_txt) == len(analyzed_txt)
        assert all(
            ranked_txt[i]["score"] >= ranked_txt[i + 1]["score"]
            for i in range(len(ranked_txt) - 1)
        )

        raw_pdf = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        clean_pdf = preprocess_text(raw_pdf)
        analyzed_pdf = analyze_sentences(clean_pdf)
        importance_pdf = calculate_word_importance(analyzed_pdf)
        ranked_pdf = rank_sentences(importance_pdf)

        assert len(ranked_pdf) == len(analyzed_pdf)
        assert all(
            ranked_pdf[i]["score"] >= ranked_pdf[i + 1]["score"]
            for i in range(len(ranked_pdf) - 1)
        )

        print("RESULT: PASS")
        print("  --- TXT Ranked Sentences (top 5 shown) ---")
        for item in ranked_txt[:5]:
            print(
                f"    Rank {item['rank']} [idx {item['index']}] "
                f"score={item['score']:.4f} | {item['sentence']}"
            )
        print("  --- PDF Ranked Sentences (top 5 shown) ---")
        for item in ranked_pdf[:5]:
            print(
                f"    Rank {item['rank']} [idx {item['index']}] "
                f"score={item['score']:.4f} | {item['sentence']}"
            )
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 5: Invalid or missing input raises ValueError
    print("\n[Test 5] Invalid & empty input validation")
    try:
        try:
            rank_sentences({})
            raise AssertionError("Expected ValueError for empty dict")
        except ValueError as err_empty:
            msg1 = str(err_empty)

        try:
            rank_sentences({"sentence_tfidf": []})
            raise AssertionError("Expected ValueError for empty sentence_tfidf")
        except ValueError as err_list:
            msg2 = str(err_list)

        print("RESULT: PASS")
        print(f"  Missing key error: {msg1}")
        print(f"  Empty list error:  {msg2}")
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
