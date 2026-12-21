"""Extractive MCQ generator and server-side grader grounded in uploaded study notes."""

import re
import secrets

from app.services.sentence_processor import tokenize_and_normalize_words
from app.services.summarizer import (
    _is_heading_sentence,
    _is_summary_candidate,
    _strip_leading_bullet,
)
from app.services.word_importance import ENGLISH_STOP_WORDS

# Ordered patterns for extracting (term, definition/explanation) pairs from notes.
_PAIR_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(
            r"^([A-Za-z][A-Za-z0-9()/\-'\u2019 ]{1,55}?)\s+stands\s+for\s+(.+?)[\.\!\?]?$",
            re.IGNORECASE,
        ),
        "stands_for",
    ),
    (
        re.compile(
            r"^([A-Za-z][A-Za-z0-9()/\-'\u2019 ]{2,55}?)\s*:\s+([A-Z].{15,}?)$",
        ),
        "labeled",
    ),
    (
        re.compile(
            r"^(?:A|An|The)\s+([A-Za-z][A-Za-z0-9()/\-'\u2019 ]{1,55}?)\s+"
            r"(?:is|are)\s+(?:a|an|the|defined\s+as|software\s+that|system\s+software\s+that)\s+(.+?)[\.\!\?]?$",
            re.IGNORECASE,
        ),
        "definition",
    ),
    (
        re.compile(
            r"^([A-Za-z][A-Za-z0-9()/\-'\u2019 ]{2,50}?)\s+"
            r"(?:is|are)\s+(?:a|an|the|defined\s+as)\s+(.+?)[\.\!\?]?$",
            re.IGNORECASE,
        ),
        "definition",
    ),
    (
        re.compile(
            r"^([A-Za-z][A-Za-z0-9()/\-'\u2019 ]{2,50}?)\s+"
            r"(means\s+that|ensures\s+that|refers\s+to|prevents|allows|translates|organizes|controls|connects|protects)\s+(.+?)[\.\!\?]?$",
            re.IGNORECASE,
        ),
        "explanation",
    ),
]

_BAD_SUBJECTS = frozenset({
    "it", "they", "this", "these", "those", "there", "here", "he", "she", "we",
    "examples", "example", "for example", "note", "however", "therefore",
})


def _clean_term(raw: str) -> str:
    """Normalize an extracted concept term."""
    cleaned = " ".join(raw.strip().strip("-•*").split())
    return cleaned


def _extract_concept_pairs(document: dict) -> list[dict]:
    """Extract grounded (term, description, source_sentence) candidates from the document."""
    pairs: list[dict] = []
    seen_terms: set[str] = set()

    for item in document["ranked_sentences"]:
        raw_sentence = item["sentence"]
        if _is_heading_sentence(raw_sentence) or not _is_summary_candidate(raw_sentence):
            continue

        sentence = _strip_leading_bullet(raw_sentence)
        if sentence.endswith("?"):
            continue

        for pattern, kind in _PAIR_PATTERNS:
            match = pattern.match(sentence)
            if not match:
                continue

            if kind == "explanation":
                term = _clean_term(match.group(1))
                verb = match.group(2).strip()
                rest = match.group(3).strip()
                desc = f"{verb} {rest}"
            else:
                term = _clean_term(match.group(1))
                desc = match.group(2).strip()

            term_lower = term.lower()
            words_in_term = term.split()
            if (
                not term
                or term_lower in _BAD_SUBJECTS
                or term_lower in seen_terms
                or len(words_in_term) > 6
                or len(desc) < 12
            ):
                break

            seen_terms.add(term_lower)
            pairs.append(
                {
                    "term": term,
                    "description": desc,
                    "kind": kind,
                    "sentence": sentence,
                    "index": item["index"],
                    "score": item["score"],
                }
            )
            break

    return pairs


def _collect_fallback_distractor_terms(document: dict, exclude_lower: set[str]) -> list[str]:
    """Collect plausible domain terms from the document for distractors when concept pairs are few."""
    candidates: list[str] = []
    seen = set(exclude_lower)

    for topic in document.get("key_topics", []):
        low = topic.lower()
        if low not in seen and len(topic) >= 2:
            seen.add(low)
            candidates.append(topic)

    for word, _ in document.get("word_scores", []):
        low = word.lower()
        if (
            low not in seen
            and len(word) >= 4
            and low not in ENGLISH_STOP_WORDS
            and not word.isdigit()
        ):
            seen.add(low)
            candidates.append(word.capitalize())
            if len(candidates) >= 20:
                break

    return candidates


def _deterministic_shuffle(items: list[str], seed_text: str) -> list[str]:
    """Order options deterministically yet varied across questions."""
    return sorted(items, key=lambda val: hash((seed_text, val)))


def generate_quiz_from_notes(
    document: dict,
    num_questions: int = 5,
    topic: str | None = None,
) -> dict:
    """
    Generate grounded 4-option MCQs from the uploaded study notes.

    Returns:
        {
            "quiz_id": str,
            "public_questions": list[dict],   # Safe for frontend (no correct_index)
            "answer_key": dict[str, dict],    # Server-side grading key
        }
    """
    target_count = max(1, min(10, int(num_questions)))
    pairs = _extract_concept_pairs(document)

    if topic and topic.strip():
        topic_tokens = set(tokenize_and_normalize_words(topic)) - ENGLISH_STOP_WORDS
        if topic_tokens:
            matching = [
                p for p in pairs
                if topic_tokens & set(tokenize_and_normalize_words(p["sentence"]))
            ]
            if matching:
                other = [p for p in pairs if p not in matching]
                pairs = matching + other

    # Fallback cloze items for very short bullet-style documents (e.g. Photosynthesis)
    if len(pairs) < 2:
        for item in document["ranked_sentences"]:
            sent = _strip_leading_bullet(item["sentence"])
            if _is_heading_sentence(sent) or not _is_summary_candidate(sent):
                continue
            tokens = [
                t for t in tokenize_and_normalize_words(sent)
                if len(t) >= 4 and t not in ENGLISH_STOP_WORDS and not t.isdigit()
            ]
            if not tokens:
                continue
            # Pick highest-IDF word in sentence as blanked term
            idf = document["idf_scores"]
            best_tok = max(tokens, key=lambda t: idf.get(t, 0.0))
            pattern = re.compile(rf"\b{re.escape(best_tok)}\b", re.IGNORECASE)
            match = pattern.search(sent)
            if not match:
                continue
            original_word = match.group(0)
            if original_word.lower() in {p["term"].lower() for p in pairs}:
                continue
            blanked = pattern.sub("______", sent, count=1)
            pairs.append(
                {
                    "term": original_word,
                    "description": blanked,
                    "kind": "cloze",
                    "sentence": sent,
                    "index": item["index"],
                    "score": item["score"],
                }
            )
            if len(pairs) >= target_count:
                break

    if not pairs:
        raise ValueError(
            "Not enough structured definitions or concepts were found in these notes to generate a quiz."
        )

    selected_pairs = pairs[:target_count]
    all_terms = [p["term"] for p in pairs]
    fallback_terms = _collect_fallback_distractor_terms(
        document,
        {t.lower() for t in all_terms},
    )

    quiz_id = f"quiz_{secrets.token_hex(6)}"
    public_questions: list[dict] = []
    answer_key: dict[str, dict] = {}

    for idx, pair in enumerate(selected_pairs, start=1):
        correct_term = pair["term"]
        distractors: list[str] = []
        used_lower = {correct_term.lower()}

        # Prefer other extracted concept terms from the same document
        for candidate_term in all_terms + fallback_terms:
            low = candidate_term.lower()
            if low in used_lower or low in pair["description"].lower():
                continue
            used_lower.add(low)
            distractors.append(candidate_term)
            if len(distractors) == 3:
                break

        if len(distractors) < 3:
            # Last-resort fill from remaining fallback terms even if partially mentioned
            for candidate_term in all_terms + fallback_terms:
                low = candidate_term.lower()
                if low not in used_lower:
                    used_lower.add(low)
                    distractors.append(candidate_term)
                    if len(distractors) == 3:
                        break

        if len(distractors) < 2:
            continue

        options = _deterministic_shuffle(
            [correct_term, *distractors[:3]],
            seed_text=f"{quiz_id}:{idx}:{correct_term}",
        )
        correct_index = options.index(correct_term)

        if pair["kind"] == "stands_for":
            prompt = f'According to your notes, which term stands for "{pair["description"]}"?'
        elif pair["kind"] == "cloze":
            prompt = f'Fill in the blank from your notes: "{pair["description"]}"'
        elif pair["kind"] == "labeled":
            prompt = f'Which concept matches this description from your notes: "{pair["description"]}"?'
        else:
            desc = pair["description"]
            # Avoid leaking the term inside the prompt
            safe_desc = re.sub(rf"\b{re.escape(correct_term)}\b", "this concept", desc, flags=re.IGNORECASE)
            prompt = f'Based on your notes, which concept {safe_desc}?' if pair["kind"] == "explanation" else f'Based on your notes, which concept is described as "{safe_desc}"?'

        q_id = f"q_{idx}"
        public_questions.append(
            {
                "id": q_id,
                "prompt": prompt,
                "options": options,
            }
        )
        answer_key[q_id] = {
            "prompt": prompt,
            "options": options,
            "correct_index": correct_index,
            "correct_option": correct_term,
            "source_sentence": pair["sentence"],
        }

    if not public_questions:
        raise ValueError(
            "Unable to build multiple-choice options from these notes. Try uploading a longer study document."
        )

    return {
        "quiz_id": quiz_id,
        "public_questions": public_questions,
        "answer_key": answer_key,
    }


def grade_quiz_submission(
    answer_key: dict[str, dict],
    submitted_answers: dict[str, int],
) -> dict:
    """Validate submitted MCQ answers server-side and build detailed review feedback."""
    results: list[dict] = []
    correct_count = 0

    for q_id, meta in answer_key.items():
        selected = submitted_answers.get(q_id)
        if selected is not None and not isinstance(selected, int):
            selected = None

        correct_idx = meta["correct_index"]
        options = meta["options"]
        is_correct = selected == correct_idx
        if is_correct:
            correct_count += 1

        selected_option = (
            options[selected]
            if isinstance(selected, int) and 0 <= selected < len(options)
            else None
        )

        results.append(
            {
                "question_id": q_id,
                "prompt": meta["prompt"],
                "selected_index": selected,
                "selected_option": selected_option,
                "correct_index": correct_idx,
                "correct_option": meta["correct_option"],
                "is_correct": is_correct,
                "explanation": meta["source_sentence"],
            }
        )

    total = len(answer_key)
    percentage = round((correct_count / total) * 100) if total > 0 else 0

    return {
        "score": correct_count,
        "total": total,
        "percentage": percentage,
        "results": results,
    }
