"""Shared document indexing helper for Interactive Learning Studio sessions."""

from collections import Counter

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.preprocessor import preprocess_text
from app.services.sentence_processor import analyze_sentences
from app.services.sentence_ranker import rank_sentences
from app.services.summarizer import (
    _extract_core_concepts,
    _is_heading_sentence,
    _map_sentence_sections,
    summarize_text,
)
from app.services.txt_extractor import extract_text_from_txt
from app.services.word_importance import ENGLISH_STOP_WORDS, calculate_word_importance


def _extract_key_topics(
    analyzed_sentences: list[dict],
    word_scores: list[tuple[str, float]],
    ranked_sentences: list[dict],
    limit: int = 6,
) -> list[str]:
    """Extract readable topic labels from headings or top TF-IDF terms."""
    topics: list[str] = []
    seen: set[str] = set()

    for item in analyzed_sentences:
        sent = item["sentence"].strip()
        if _is_heading_sentence(sent):
            # Strip leading numbering like "1. " or "Chapter 1: "
            cleaned = sent.lstrip("0123456789.) ").strip().rstrip(":")
            lower = cleaned.lower()
            if (
                cleaned
                and 3 <= len(cleaned) <= 48
                and lower not in seen
                and not lower.startswith(("introduction", "overview", "summary", "conclusion"))
            ):
                seen.add(lower)
                topics.append(cleaned)
                if len(topics) >= limit:
                    return topics

    # Fall back to core concepts / top TF-IDF content words
    core_terms, _ = _extract_core_concepts(ranked_sentences)
    word_counts: Counter[str] = Counter()
    for word, score in word_scores:
        if len(word) >= 3 and word not in ENGLISH_STOP_WORDS and not word.isdigit():
            bonus = 1.25 if word in core_terms else 1.0
            word_counts[word] = int(score * 1000 * bonus)

    for word, _ in word_counts.most_common(limit * 2):
        label = word.upper() if len(word) <= 4 and word in {"tcp", "udp", "dns", "http", "sql", "dbms", "lan", "wan", "man", "cpu", "ram", "acid"} else word.capitalize()
        if label.lower() not in seen:
            seen.add(label.lower())
            topics.append(label)
            if len(topics) >= limit:
                break

    return topics


def build_document_context(
    temp_file_path: str,
    filename: str,
    extension: str,
) -> dict:
    """
    Extract, preprocess, and index a PDF or TXT study document once.

    Reuses existing Phase 2 and Day 1–4 modules without modifying them.
    """
    if extension == ".pdf":
        raw_text = extract_text_from_pdf(temp_file_path)
    else:
        raw_text = extract_text_from_txt(temp_file_path)

    clean_text = preprocess_text(raw_text)
    analyzed_sentences = analyze_sentences(clean_text)
    word_importance = calculate_word_importance(analyzed_sentences)
    ranked_sentences = rank_sentences(word_importance)
    summary = summarize_text(clean_text)
    section_by_index = _map_sentence_sections(ranked_sentences)
    key_topics = _extract_key_topics(
        analyzed_sentences,
        word_importance["word_scores"],
        ranked_sentences,
    )

    return {
        "filename": filename,
        "file_type": extension.lstrip("."),
        "total_sentences": len(analyzed_sentences),
        "clean_text": clean_text,
        "analyzed_sentences": analyzed_sentences,
        "idf_scores": word_importance["idf_scores"],
        "sentence_tfidf": word_importance["sentence_tfidf"],
        "word_scores": word_importance["word_scores"],
        "ranked_sentences": ranked_sentences,
        "section_by_index": section_by_index,
        "key_topics": key_topics,
        "summary": summary,
    }
