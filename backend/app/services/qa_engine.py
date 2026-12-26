"""Note-grounded Question Answering engine using existing TF-IDF & NLP utilities."""

import math
import re

from app.services.sentence_processor import tokenize_and_normalize_words
from app.services.summarizer import (
    _is_definition_sentence,
    _is_heading_sentence,
    _is_summary_candidate,
    _starts_with_context_pronoun,
    _strip_leading_bullet,
)
from app.services.word_importance import ENGLISH_STOP_WORDS

# Conversational question words that should not dominate retrieval matching.
_QUERY_FILLER_WORDS = frozenset({
    "explain", "define", "describe", "tell", "me", "about", "please",
    "give", "example", "examples", "brief", "short", "detail", "details",
    "difference", "between", "mean", "means", "meaning", "does", "work",
    "works", "help", "understand", "study", "notes", "note",
})


def _extract_query_terms(question: str) -> list[str]:
    """Return normalized content terms from a student's question."""
    tokens = tokenize_and_normalize_words(question)
    filtered = [
        tok
        for tok in tokens
        if len(tok) > 1
        and tok not in ENGLISH_STOP_WORDS
        and tok not in _QUERY_FILLER_WORDS
    ]
    # Fallback if the user asked a very short question with only common words
    if not filtered:
        filtered = [tok for tok in tokens if tok not in ENGLISH_STOP_WORDS]
    return filtered


def _cosine_overlap_score(
    query_terms: set[str],
    sent_tfidf: dict[str, float],
    idf_scores: dict[str, float],
) -> float:
    """Compute TF-IDF cosine-like relevance between query terms and a sentence."""
    if not query_terms or not sent_tfidf:
        return 0.0

    dot = 0.0
    q_norm_sq = 0.0
    for term in query_terms:
        q_weight = idf_scores.get(term, 1.0)
        q_norm_sq += q_weight * q_weight
        if term in sent_tfidf:
            dot += q_weight * sent_tfidf[term]

    if dot <= 0.0:
        return 0.0

    s_norm_sq = sum(val * val for val in sent_tfidf.values())
    if s_norm_sq <= 0.0 or q_norm_sq <= 0.0:
        return 0.0

    return dot / (math.sqrt(q_norm_sq) * math.sqrt(s_norm_sq))


_QA_META_RE = re.compile(
    r"^(?:testing\s+note|test\s+note|note\s*:\s*this\s+(?:sample\s+)?document)\b"
    r"|\b(?:summarizer\s+can\s+be\s+evaluated|for\s+testing\s+purposes)\b",
    re.IGNORECASE,
)


def _is_qa_meta_noise(sentence: str) -> bool:
    """Exclude test/evaluation meta notes from student Q&A answers."""
    return bool(_QA_META_RE.search(sentence.strip()))


def answer_question_from_notes(
    document: dict,
    question: str,
    max_sentences: int = 3,
) -> dict:
    """
    Answer a student's question grounded strictly in the session's uploaded notes.

    Returns:
        {
            "answer": str,
            "supporting_sentences": list[str],
            "found_in_notes": bool,
        }
    """
    cleaned_question = question.strip()
    if not cleaned_question:
        raise ValueError("Please enter a question about your notes.")

    query_terms = _extract_query_terms(cleaned_question)
    query_set = set(query_terms)

    analyzed = document["analyzed_sentences"]
    sentence_tfidf = document["sentence_tfidf"]
    idf_scores = document["idf_scores"]
    by_index = {item["index"]: item for item in analyzed}

    if not query_set:
        return {
            "answer": (
                "I could not identify a specific topic in your question. "
                "Try asking about a concept or term from your uploaded notes, "
                f"such as: {', '.join(document.get('key_topics', [])[:4]) or 'a key definition'}."
            ),
            "supporting_sentences": [],
            "found_in_notes": False,
        }

    scored: list[tuple[float, int, str]] = []
    lowered_phrase = " ".join(query_terms)

    for tfidf_item in sentence_tfidf:
        idx = tfidf_item["index"]
        sentence = tfidf_item["sentence"]
        if (
            _is_heading_sentence(sentence)
            or not _is_summary_candidate(sentence)
            or _is_qa_meta_noise(sentence)
        ):
            continue

        sent_tokens = set(by_index[idx]["tokens"])
        overlap = query_set & sent_tokens
        if not overlap:
            continue

        base = _cosine_overlap_score(query_set, tfidf_item["tfidf_scores"], idf_scores)
        coverage = len(overlap) / len(query_set)
        score = (base * 0.65) + (coverage * 0.35)

        if len(query_terms) >= 2 and lowered_phrase in sentence.lower():
            score += 0.25

        if _is_definition_sentence(sentence):
            score += 0.12

        scored.append((score, idx, sentence))

    scored.sort(key=lambda item: (-item[0], item[1]))

    # Require a meaningful match threshold so we never hallucinate out-of-scope answers
    if not scored or scored[0][0] < 0.14:
        topics_hint = ", ".join(document.get("key_topics", [])[:4])
        hint_text = f" Topics covered in your notes include: {topics_hint}." if topics_hint else ""
        return {
            "answer": (
                f'Your uploaded notes ("{document["filename"]}") do not appear to cover '
                f'"{cleaned_question}".{hint_text}'
            ),
            "supporting_sentences": [],
            "found_in_notes": False,
        }

    chosen_indices: list[int] = []
    top_score = scored[0][0]

    for score, idx, _ in scored:
        if len(chosen_indices) >= max_sentences:
            break
        if chosen_indices and score < top_score * 0.45:
            break
        if idx not in chosen_indices:
            chosen_indices.append(idx)

    # If the best sentence starts with a context pronoun (e.g., "It ..."), include its preceding sentence
    if chosen_indices:
        first_idx = min(chosen_indices)
        first_sent = by_index[first_idx]["sentence"]
        prev_idx = first_idx - 1
        if (
            _starts_with_context_pronoun(first_sent)
            and prev_idx in by_index
            and prev_idx not in chosen_indices
            and not _is_heading_sentence(by_index[prev_idx]["sentence"])
            and _is_summary_candidate(by_index[prev_idx]["sentence"])
        ):
            chosen_indices.append(prev_idx)

    chosen_indices.sort()
    supporting = [_strip_leading_bullet(by_index[idx]["sentence"]) for idx in chosen_indices]
    # Format multi-sentence answers as structured bullet points instead of a single dense paragraph
    if len(supporting) > 1:
        answer_text = "\n".join(f"• {s}" for s in supporting)
    else:
        answer_text = supporting[0]

    return {
        "answer": answer_text,
        "supporting_sentences": supporting,
        "found_in_notes": True,
    }
