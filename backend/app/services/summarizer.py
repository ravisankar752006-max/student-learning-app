"""Day 4 NLP service: extractive short and detailed study notes summarization."""

from collections import Counter
import math
import re

from app.services.sentence_processor import analyze_sentences, tokenize_and_normalize_words
from app.services.word_importance import ENGLISH_STOP_WORDS, calculate_word_importance
from app.services.sentence_ranker import (
    rank_sentences,
    sort_sentences_by_original_order,
)


_NUMBERED_PREFIX_RE = re.compile(r"^\d+(?:\.\d+)*[.)]\s+(.+)$")
_SECTION_LABEL_RE = re.compile(r"^(?:page|chapter|section|unit|module|topic)\s+\d+\s*:", re.IGNORECASE)
_CONTEXT_PRONOUN_RE = re.compile(
    r"^(?:it|its|they|their|he|she|his|her)\b"
    r"|^(?:this|these|those)\s+(?:is|are|was|were|be|been|being|can|could|may|might|"
    r"will|would|shall|should|must|has|have|had|do|does|did|seems|appears|becomes|remains)\b"
    r"|^(?:this|these|those)\s+(?:propert(?:y|ies)|features?|concepts?|rules?|methods?|"
    r"techniques?|characteristics?|advantages?|benefits?|challenges?)\b"
    r"|^(?:however|therefore|moreover|furthermore|additionally|for\s+example|for\s+instance)\b",
    re.IGNORECASE,
)
_FORMAL_DEFINITION_RE = re.compile(
    r"^(?:[A-Za-z0-9()/\-'\u2019]+\s+){1,6}"
    r"(?:(?:is|are)\s+(?:a|an|the|(?:[A-Za-z0-9()/\-'\u2019]+\s+){1,2}(?:that|which))|stands\s+for|refers\s+to|"
    r"is\s+defined\s+as|can\s+be\s+defined\s+as)\b",
    re.IGNORECASE,
)
_CONCEPT_EXPLANATION_RE = re.compile(
    r"^(?:[A-Za-z0-9()/\-'\u2019]+\s+){1,6}"
    r"(?:means\s+that|ensures\s+that|allows|consists?\s+of|"
    r"(?:is|are)\s+(?:divided|classified|grouped)\s+into|can\s+be\s+grouped\s+into|"
    r"explains?\s+how|occurs?\s+when|forms?\s+when|develops?\s+through|results?\s+in|"
    r"differs?\s+from|(?:is|are)\s+related\s+to|lies?\s+beneath|depends?\s+on|"
    r"expresses|describes|indicates|defines)\b",
    re.IGNORECASE,
)
_CONCEPT_PREVENTS_RE = re.compile(
    r"^(?!(?:the|a|an)\b)(?:[A-Za-z0-9()/\-]+\s+){1,3}prevents\b",
    re.IGNORECASE,
)
_ILLUSTRATIVE_EXAMPLE_RE = re.compile(
    r"\b(?:is|are)\s+(?:a|an|the|one)\s+(?:[A-Za-z0-9()/\-]+\s+){0,3}examples?\s+of\b",
    re.IGNORECASE,
)
_MMR_GENERIC_WORDS = frozenset({"one", "another"})
_STANDALONE_INTERJECTIONS = frozenset({
    "oh", "hurray", "hooray", "wow", "alas", "ouch", "oops", "hey", "hi",
    "hello", "bravo", "yay", "ah", "aha", "uh", "um", "phew", "whoa", "ugh",
})
_EXAMPLE_LIST_RE = re.compile(
    r"^(?:(?:common|popular|well-known|some|typical)\s+)?examples?"
    r"(?:\s+of\s+(?:[A-Za-z0-9()/\-]+\s+){1,5}|\s+)include\b"
    r"|^(?:for\s+)?examples?\s*:|^e\.g\.[\s,:]",
    re.IGNORECASE,
)
_NON_CONCEPT_LABEL_RE = re.compile(
    r"^(?:(?:for\s+)?examples?|notes?|tips?|warnings?|cautions?|reminders?|"
    r"quick\s+revision|revision|summary|overview|key\s+points?|instructions?|"
    r"(?:page|section|chapter|unit|module|topic)\s+\d+)\s*$",
    re.IGNORECASE,
)
_LABELED_DEFINITION_RE = re.compile(
    r"^([A-Za-z0-9()/\-'\u2019]+(?:\s+[A-Za-z0-9()/\-'\u2019]+){0,5})\s*:\s+(.+)$"
)
_GENERIC_LEADIN_RE = re.compile(
    r"\b(?:provides?|performs?|has|have|offers?|includes?|covers?|involves?)\s+"
    r"(?:several|many|various|multiple|different|numerous)\s+"
    r"(?:[A-Za-z\-]+\s+){0,2}"
    r"(?:functions?|features?|types?|steps?|methods?|roles?|tasks?|purposes?|"
    r"stages?|components?|benefits?|advantages?|challenges?|operations?)\b",
    re.IGNORECASE,
)
_MID_CONTEXT_REFERENCE_RE = re.compile(
    r"^(?:in|on|at|for|during|within|under)\s+(?:a|an|the)\s+"
    r"[A-Za-z0-9\-]+(?:\s+[A-Za-z0-9\-]+){0,2},\s+(?:it|they)\b"
    r"|\b(?:this|these|those)\s+(?:risks?|issues?|problems?|challenges?|"
    r"conditions?|properties|steps?|methods?|techniques?|errors?|threats?|limitations?)\b"
    r"|^the\s+(?:(?:two|three|four|five|\d+)(?:\s+(?:main|key|primary|necessary|essential|basic|major))?|"
    r"(?:main|key|primary|necessary|essential|basic|major))\s+"
    r"(?:conditions?|steps?|stages?|types?|causes?|factors?|reasons?)\s+(?:are|include)\b",
    re.IGNORECASE,
)
_META_INSTRUCTION_RE = re.compile(
    r"^(?:note|instructions?|disclaimer|readme|notice)\s*:.*"
    r"\b(?:test(?:ing)?|evaluat(?:e|ion)|sample\s+(?:document|file|pdf|notes?)|"
    r"demo|summariz\w*|upload|application|module|prototype)\b"
    r"|^(?:upload|submit|use|open)\s+this\s+(?:pdf|file|document|text|sample)\b"
    r"|^this\s+(?:sample\s+)?(?:document|file|pdf|text)\s+(?:is\s+)?"
    r"(?:intended|designed|created|provided|used)\s+(?:for|to)\s+"
    r"(?:test\w*|evaluat\w*|demo\w*|benchmark\w*)\b",
    re.IGNORECASE,
)
_QUOTED_SPAN_RE = re.compile(r'"[^"]+"|\u201c[^\u201d]+\u201d|\'[^\']{6,}\'|\u2018[^\u2019]{6,}\u2019')
_CONNECTOR_WORDS = {
    "a", "an", "and", "as", "at", "by", "for", "from", "in",
    "into", "of", "on", "or", "the", "to", "with",
}
_INCOMPLETE_FRAGMENT_STARTERS = {
    "to", "for", "of", "in", "on", "at", "by", "with", "from", "into",
    "onto", "upon", "about", "against", "between", "through", "during",
    "before", "after", "above", "below", "under", "over", "because",
    "since", "although", "though", "while", "whereas", "unless", "until",
    "resulting", "leading", "causing", "including", "such", "and", "or",
    "but", "nor", "yet", "so", "which", "that", "who", "whom", "whose",
    "where", "when",
}


def _normalize_for_dedup(sentence: str) -> str:
    """Create a normalized comparison key to detect duplicate sentences."""
    normalized = " ".join(re.findall(r"[a-z0-9]+", sentence.lower()))
    return normalized or sentence.strip().lower()


def _deduplicate_ranked_sentences(ranked_sentences: list[dict]) -> list[dict]:
    """
    Remove duplicate sentences while keeping the highest-ranked occurrence.

    Args:
        ranked_sentences: List of ranked sentence dicts sorted from rank 1 downward.

    Returns:
        Deduplicated list preserving rank order.

    Raises:
        ValueError: If ranked_sentences is empty.
    """
    if not ranked_sentences:
        raise ValueError("Cannot summarize an empty ranked sentence list.")

    seen_keys: set[str] = set()
    unique_sentences: list[dict] = []

    for item in ranked_sentences:
        sentence_text = item.get("sentence", "").strip()
        if not sentence_text:
            continue

        dedup_key = _normalize_for_dedup(sentence_text)
        if dedup_key in seen_keys:
            continue

        seen_keys.add(dedup_key)
        unique_sentences.append(item)

    if not unique_sentences:
        raise ValueError("No valid non-empty sentences available for summarization.")

    return unique_sentences


def _is_bullet_sentence(sentence: str) -> bool:
    """Return True if the line starts with a bullet point marker."""
    return bool(re.match(r"^(?:[-*•])\s+\S+", sentence))


def _is_title_case_or_caps(text: str) -> bool:
    """Return True if text looks like a short Title Case or ALL CAPS heading."""
    # Keep only tokens containing letters or digits so punctuation separators
    # like '-', '–', '—', '&', and '/' do not break Title Case detection.
    alnum_words = [
        cleaned
        for raw_word in text.split()
        if (cleaned := raw_word.strip("()[]{}\"'"))
        and any(ch.isalnum() for ch in cleaned)
    ]
    if not (1 <= len(alnum_words) <= 10):
        return False

    significant = [
        word
        for word in alnum_words
        if word.lower() not in _CONNECTOR_WORDS
    ]
    if not significant:
        return False

    return all(word[0].isupper() or word[0].isdigit() for word in significant)


def _is_incomplete_lowercase_fragment(text: str) -> bool:
    """
    Return True if text is a lowercase-starting trailing fragment
    (e.g., 'to handle deadlocks.', 'because of the resource limitation.').

    Preserves legitimate lowercase-initial technical terms (e.g., 'iOS', 'mRNA')
    and normal lowercase-written sentences that do not begin with fragment starters.
    """
    if not text or not text[0].islower():
        return False

    first_token_match = re.match(r"^[A-Za-z0-9]+", text)
    if not first_token_match:
        return False

    first_word = first_token_match.group(0)
    # Preserve mixed-case technical terms such as iOS, macOS, mRNA, eBPF.
    if any(ch.isupper() for ch in first_word[1:]):
        return False

    return first_word.lower() in _INCOMPLETE_FRAGMENT_STARTERS


def _is_heading_sentence(sentence: str) -> bool:
    """Return True if a line is a genuine document or section heading."""
    text = sentence.strip()
    if not text or _is_bullet_sentence(text):
        return False

    if not re.findall(r"[A-Za-z]+", text):
        return False

    if text.endswith(":"):
        return True

    if text[-1] in {".", "!", "?", ",", ";", "-"}:
        return False

    return bool(
        _NUMBERED_PREFIX_RE.match(text)
        or _SECTION_LABEL_RE.match(text)
        or _is_title_case_or_caps(text)
    )


def _map_sentence_sections(ranked_sentences: list[dict]) -> dict[int, int]:
    """Map each sentence's original index to a sequential section ID using true headings."""
    ordered = sort_sentences_by_original_order(ranked_sentences)
    section_by_index: dict[int, int] = {}
    current_section = 0

    for item in ordered:
        idx = int(item.get("index", 0))
        sentence = item.get("sentence", "")
        if _is_heading_sentence(sentence):
            current_section += 1
        section_by_index[idx] = current_section

    return section_by_index


def _is_standalone_interjection(text: str) -> bool:
    """Return True for standalone 1-2 word interjections such as 'Oh!' or 'Hurray!'."""
    words = [w.lower() for w in re.findall(r"[A-Za-z]+", text)]
    return bool(words) and len(words) <= 2 and all(w in _STANDALONE_INTERJECTIONS for w in words)


def _is_meta_instruction(text: str) -> bool:
    """Return True for non-learning document/testing/upload meta-instructions."""
    return bool(_META_INSTRUCTION_RE.search(text.strip()))


def _is_standalone_quotation(sentence: str) -> bool:
    """
    Return True if a sentence consists primarily of a standalone quotation or dialogue
    without explanatory framing (>= 75% of alphabetic characters inside quotes).
    """
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    if not cleaned:
        return False

    if (
        (cleaned[0] == '"' and cleaned[-1] == '"')
        or (cleaned[0] == "\u201c" and cleaned[-1] == "\u201d")
    ):
        return True

    total_alpha = sum(1 for ch in cleaned if ch.isalpha())
    if total_alpha == 0:
        return False

    quoted_alpha = sum(
        sum(1 for ch in match.group(0) if ch.isalpha())
        for match in _QUOTED_SPAN_RE.finditer(cleaned)
    )
    return (quoted_alpha / total_alpha) >= 0.75


def _is_review_question(sentence: str) -> bool:
    """Return True if a sentence is a standalone question ending in '?'."""
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    return cleaned.endswith("?") and not _is_standalone_quotation(cleaned)


def _is_summary_candidate(sentence: str) -> bool:
    """
    Return True if a sentence is suitable for inclusion in a summary.

    Excludes headings (numbered, colon-ended, section-labeled, or Title Case/ALL CAPS
    without terminal punctuation) and incomplete/non-alphabetic fragments, while
    preserving meaningful short sentences ending in '.', '!', or '?' and meaningful bullets.
    """
    text = sentence.strip()
    if not text:
        return False

    # Require at least one alphabetic word so pure numbers or symbols are excluded.
    alpha_words = re.findall(r"[A-Za-z]+", text)
    if not alpha_words:
        return False

    # Exclude lines ending in incomplete/heading punctuation.
    if text[-1] in {",", ";", "-", ":"}:
        return False

    ends_cleanly = text[-1] in {".", "!", "?"}

    # Meaningful bullet points (e.g., '- Water (H2O) absorbed by roots') are kept.
    if _is_bullet_sentence(text):
        body = text[1:].strip()
        body_words = re.findall(r"[A-Za-z0-9]+", body)
        return ends_cleanly or len(body_words) >= 2

    # Meaningful complete sentences ending in '.', '!', or '?' are preserved even if short,
    # unless they are standalone interjections, meta/testing instructions, or incomplete fragments.
    if ends_cleanly:
        if _is_standalone_interjection(text) or _is_meta_instruction(text):
            return False
        return not _is_incomplete_lowercase_fragment(text)

    # Lines without terminal punctuation: filter out numbered headings, section labels,
    # Title Case / ALL CAPS headings, and bare single-word labels.
    if _NUMBERED_PREFIX_RE.match(text):
        return False

    if _SECTION_LABEL_RE.match(text):
        return False

    if _is_title_case_or_caps(text):
        return False

    if len(alpha_words) <= 2:
        return False

    return True


def _prepare_summary_candidates(ranked_sentences: list[dict]) -> list[dict]:
    """
    Deduplicate ranked sentences and filter out headings/fragments.

    Falls back to deduplicated sentences if every item was filtered out.
    """
    unique_ranked = _deduplicate_ranked_sentences(ranked_sentences)
    filtered = [
        item for item in unique_ranked
        if _is_summary_candidate(item.get("sentence", ""))
    ]
    return filtered if filtered else unique_ranked


def _starts_with_context_pronoun(sentence: str) -> bool:
    """Return True if a sentence opens with a context-dependent pronoun."""
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    return bool(_CONTEXT_PRONOUN_RE.match(cleaned))


def _has_mid_context_dependency(sentence: str) -> bool:
    """
    Return True if a sentence relies on earlier context via a prepositional opener +
    subject pronoun ('In a hospital, it...'), a mid/trailing abstract demonstrative
    ('...these risks.'), or an unanchored enumerated-list opener ('The four necessary conditions are...').
    """
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    return bool(_MID_CONTEXT_REFERENCE_RE.search(cleaned))


def _is_context_dependent_sentence(sentence: str) -> bool:
    """Return True if a sentence depends on preceding context to stand alone cleanly."""
    return _starts_with_context_pronoun(sentence) or _has_mid_context_dependency(sentence)


def _strip_definition_prefix(sentence: str) -> str:
    """Clean a sentence and return empty string if guarded against definition classification."""
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()

    if not cleaned or _starts_with_context_pronoun(cleaned):
        return ""

    if cleaned.endswith("?") or re.match(
        r"^(?:what|which|who|whom|whose|where|when|why|how)\b",
        cleaned,
        re.IGNORECASE,
    ):
        return ""

    if re.match(r"^(?:there|here)\b", cleaned, re.IGNORECASE):
        return ""

    if _ILLUSTRATIVE_EXAMPLE_RE.search(cleaned):
        return ""

    return cleaned


def _extract_labeled_definition_body(sentence: str) -> str:
    """
    Extract and validate the declarative body of a labeled definition such as
    'Term (ACR): Explanation.' or 'Term: X is a ...'.

    Returns an empty string if the label is a non-concept prefix (e.g., Example,
    Note, Tip, Warning, Quick Revision, Page 1) or if the body is not a complete
    declarative sentence of at least 4 alphabetic words.
    """
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    if not cleaned:
        return ""

    match = _LABELED_DEFINITION_RE.match(cleaned)
    if not match:
        return ""

    label = match.group(1).strip()
    body = match.group(2).strip()
    if not re.search(r"[A-Za-z]", label) or _NON_CONCEPT_LABEL_RE.match(label):
        return ""

    if not body.endswith("."):
        return ""

    if len(re.findall(r"[A-Za-z]+", body)) < 4:
        return ""

    if _is_incomplete_lowercase_fragment(body):
        return ""

    return _strip_definition_prefix(body)


def _is_formal_definition_sentence(sentence: str) -> bool:
    """
    Return True if a sentence formally defines a concept ('X is a/an/the...',
    'X is <noun phrase> that/which...', 'X stands for...', 'X refers to...',
    'X is defined as...', 'X can be defined as...', or 'Term: <formal def>').
    """
    cleaned = _strip_definition_prefix(sentence)
    if cleaned and _FORMAL_DEFINITION_RE.match(cleaned):
        return True
    labeled_body = _extract_labeled_definition_body(sentence)
    return bool(labeled_body and _FORMAL_DEFINITION_RE.match(labeled_body))


def _is_concept_explanation_sentence(sentence: str) -> bool:
    """
    Return True if a sentence explains a concept's role or behavior
    ('X means that...', 'X ensures that...', 'X allows...', bare-concept
    'X prevents...', or a validated labeled definition 'Term (ACR): ...').
    """
    if _is_formal_definition_sentence(sentence):
        return False
    cleaned = _strip_definition_prefix(sentence)
    if cleaned and (_CONCEPT_EXPLANATION_RE.match(cleaned) or _CONCEPT_PREVENTS_RE.match(cleaned)):
        return True
    return bool(_extract_labeled_definition_body(sentence))


def _is_definition_sentence(sentence: str) -> bool:
    """Return True if a sentence is either a formal definition or a concept explanation."""
    return _is_formal_definition_sentence(sentence) or _is_concept_explanation_sentence(sentence)


def _calculate_position_boost(
    index: int,
    total_sentences: int,
    max_boost: float,
) -> float:
    """
    Compute a small tapering boost for introductory sentences.

    Only sentences within the opening ~30% of the document receive a boost,
    keeping TF-IDF as the primary ranking signal.
    """
    if total_sentences <= 1 or max_boost <= 0.0:
        return 0.0

    intro_cutoff = max(1, round(total_sentences * 0.30))
    if index >= intro_cutoff:
        return 0.0

    return max_boost * (1.0 - (index / intro_cutoff))


def _score_for_selection(
    item: dict,
    total_sentences: int,
    pronoun_penalty: float,
    max_position_boost: float,
    definition_boost: float = 0.0,
) -> float:
    """Compute selection score from TF-IDF base score, position boost, definition boost, and pronoun penalty."""
    base_score = float(item.get("score", 0.0))
    index = int(item.get("index", 0))
    sentence = item.get("sentence", "")

    boost = _calculate_position_boost(index, total_sentences, max_position_boost)
    def_boost = definition_boost if _is_definition_sentence(sentence) else 0.0
    penalty = pronoun_penalty if _starts_with_context_pronoun(sentence) else 0.0
    multiplier = max(0.1, 1.0 + boost + def_boost - penalty)
    return base_score * multiplier


def _rank_candidates_for_selection(
    candidates: list[dict],
    total_sentences: int,
    pronoun_penalty: float,
    max_position_boost: float,
    definition_boost: float = 0.0,
) -> list[dict]:
    """Order candidate sentences by adjusted selection score (tie-break by index)."""
    return sorted(
        candidates,
        key=lambda item: (
            -_score_for_selection(
                item,
                total_sentences,
                pronoun_penalty,
                max_position_boost,
                definition_boost,
            ),
            int(item.get("index", 0)),
        ),
    )


def _get_content_tokens(sentence: str) -> set[str]:
    """Return normalized content tokens excluding ENGLISH_STOP_WORDS and generic MMR tokens."""
    tokens = tokenize_and_normalize_words(sentence)
    return {
        token
        for token in tokens
        if token not in ENGLISH_STOP_WORDS and token not in _MMR_GENERIC_WORDS
    }


def _jaccard_similarity(tokens_a: set[str], tokens_b: set[str]) -> float:
    """Calculate Jaccard similarity between two token sets (0.0 if either is empty)."""
    if not tokens_a or not tokens_b:
        return 0.0

    union = tokens_a | tokens_b
    if not union:
        return 0.0

    return len(tokens_a & tokens_b) / len(union)


def _extract_core_concepts(
    ranked_sentences: list[dict],
) -> tuple[set[str], set[tuple[str, str]]]:
    """
    Generically extract core single-word concepts and multi-word bigrams
    from document headings and repeated content phrases (no subject hardcoding).
    """
    heading_terms: set[str] = set()
    bigram_counts: Counter[tuple[str, str]] = Counter()
    doc_word_counts: Counter[str] = Counter()

    for item in ranked_sentences:
        sentence = item.get("sentence", "")
        raw_tokens = [
            tok for tok in tokenize_and_normalize_words(sentence)
            if len(tok) > 1 and tok not in ENGLISH_STOP_WORDS and not tok.isdigit()
        ]
        if _is_heading_sentence(sentence):
            heading_terms.update(raw_tokens)

        unique_in_sent = set(raw_tokens)
        for tok in unique_in_sent:
            doc_word_counts[tok] += 1

        seen_bigrams = set(zip(raw_tokens, raw_tokens[1:]))
        for bg in seen_bigrams:
            bigram_counts[bg] += 1

    # Core bigrams are meaningful 2-word concepts appearing in >= 2 sentences/headings.
    core_bigrams = {bg for bg, freq in bigram_counts.items() if freq >= 2}

    # Core terms combine heading terms with top repeated document content words (freq >= 3).
    top_doc_terms = {
        word for word, freq in doc_word_counts.most_common(6) if freq >= 3
    }
    core_terms = heading_terms | top_doc_terms
    return core_terms, core_bigrams


def _calculate_concept_boost(
    sentence: str,
    core_terms: set[str],
    core_bigrams: set[tuple[str, str]],
    max_concept_boost: float,
    is_explanatory: bool,
) -> float:
    """
    Compute a small, capped boost for sentences covering multiple core document concepts.

    Explanatory/definition sentences covering core concepts can reach max_concept_boost;
    ordinary sentences are capped at half to avoid blindly boosting repetitive sentences.
    """
    if max_concept_boost <= 0.0 or (not core_terms and not core_bigrams):
        return 0.0

    if _starts_with_context_pronoun(sentence):
        return 0.0

    ordered_tokens = [
        tok for tok in tokenize_and_normalize_words(sentence)
        if len(tok) > 1 and tok not in ENGLISH_STOP_WORDS and not tok.isdigit()
    ]
    if not ordered_tokens:
        return 0.0

    term_hits = len(set(ordered_tokens) & core_terms)
    bigram_hits = len(set(zip(ordered_tokens, ordered_tokens[1:])) & core_bigrams)

    # Require at least one core bigram or >= 2 distinct core terms (or 1 core term for explanatory defs)
    concept_units = term_hits + (2 * bigram_hits)
    if not is_explanatory and concept_units < 2:
        return 0.0
    if concept_units == 0:
        return 0.0

    effective_cap = max_concept_boost if is_explanatory else (max_concept_boost * 0.4)
    strength = min(1.0, concept_units / 4.0)
    return effective_cap * strength


def _normalize_topic_token(token: str) -> str:
    """Lightly normalize simple plural nouns (e.g., 'systems' -> 'system') for title matching."""
    if len(token) > 4 and token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


def _extract_document_title_terms(ranked_sentences: list[dict]) -> set[str]:
    """Extract normalized topic terms from the document's opening heading/title."""
    ordered = sort_sentences_by_original_order(ranked_sentences)
    for item in ordered[:3]:
        sentence = item.get("sentence", "")
        if _is_heading_sentence(sentence):
            return {
                _normalize_topic_token(tok)
                for tok in tokenize_and_normalize_words(sentence)
                if len(tok) > 1 and tok not in ENGLISH_STOP_WORDS and not tok.isdigit()
            }
    return set()


def _is_example_list_sentence(sentence: str) -> bool:
    """Return True if a sentence primarily lists examples (e.g., 'Examples of X include...')."""
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    return bool(_EXAMPLE_LIST_RE.match(cleaned))


def _is_generic_section_leadin(sentence: str) -> bool:
    """
    Return True if a sentence is an umbrella-style section lead-in announcing
    generic functions/features/types/steps without enumerating them (no colon).
    """
    cleaned = sentence.strip()
    if _is_bullet_sentence(cleaned):
        cleaned = cleaned[1:].strip()
    if not cleaned or ":" in cleaned:
        return False
    if _is_formal_definition_sentence(cleaned) or _is_concept_explanation_sentence(cleaned):
        return False
    return bool(_GENERIC_LEADIN_RE.search(cleaned))


def _calculate_title_alignment_boost(
    sentence: str,
    title_terms: set[str],
    is_intro_definition: bool,
    max_title_boost: float,
) -> float:
    """Give a small, capped boost to introductory definitions aligned with the document title."""
    if not is_intro_definition or max_title_boost <= 0.0 or not title_terms:
        return 0.0

    sent_terms = {
        _normalize_topic_token(tok)
        for tok in tokenize_and_normalize_words(sentence)
        if len(tok) > 1 and tok not in ENGLISH_STOP_WORDS and not tok.isdigit()
    }
    matches = len(sent_terms & title_terms)
    min_needed = 2 if len(title_terms) >= 3 else 1
    if matches < min_needed:
        return 0.0

    return max_title_boost * min(1.0, matches / max(2, min(len(title_terms), 4)))


def _select_diverse_sentences(
    candidates: list[dict],
    count: int,
    total_sentences: int,
    pronoun_penalty: float,
    max_position_boost: float,
    definition_boost: float,
    diversity_weight: float,
    section_by_index: dict[int, int] | None = None,
    section_boost: float = 0.0,
    max_def_section_boost: float = 0.15,
    core_terms: set[str] | None = None,
    core_bigrams: set[tuple[str, str]] | None = None,
    max_concept_boost: float = 0.0,
    title_terms: set[str] | None = None,
    max_title_boost: float = 0.0,
    example_list_penalty: float = 0.0,
    explanation_boost: float | None = None,
    explanation_concept_boost: bool = True,
) -> list[dict]:
    """
    Select up to `count` sentences using iterative MMR diversity control,
    dynamic context awareness, capped section/definition/concept/title bonuses,
    and cautious example-list handling, then restore chronological order.
    """
    if count < 1 or not candidates:
        return []

    eff_explanation_boost = definition_boost if explanation_boost is None else explanation_boost
    terms_set = core_terms or set()
    bigrams_set = core_bigrams or set()
    doc_title_terms = title_terms or set()
    is_short_mode = definition_boost >= 0.10
    question_ratio = (
        sum(1 for item in candidates if _is_review_question(item.get("sentence", "")))
        / len(candidates)
    )
    is_qa_document = question_ratio >= 0.40

    section_explanatory_indices: dict[int, list[int]] = {}
    if section_by_index is not None:
        for item in candidates:
            s_text = item.get("sentence", "")
            if _is_formal_definition_sentence(s_text) or _is_concept_explanation_sentence(s_text):
                s_idx = int(item.get("index", 0))
                s_sec = section_by_index.get(s_idx, 0)
                section_explanatory_indices.setdefault(s_sec, []).append(s_idx)

    scored_pool = []
    for item in candidates:
        base_tfidf = float(item.get("score", 0.0))
        idx = int(item.get("index", 0))
        sentence = item.get("sentence", "")
        pos_boost = _calculate_position_boost(idx, total_sentences, max_position_boost)
        is_formal_def = _is_formal_definition_sentence(sentence)
        is_concept_exp = _is_concept_explanation_sentence(sentence)
        def_boost = (
            definition_boost
            if is_formal_def
            else (eff_explanation_boost if is_concept_exp else 0.0)
        )
        concept_boost = _calculate_concept_boost(
            sentence,
            terms_set,
            bigrams_set,
            max_concept_boost,
            is_explanatory=(is_formal_def or (is_concept_exp and explanation_concept_boost)),
        )
        title_boost = _calculate_title_alignment_boost(
            sentence,
            doc_title_terms,
            is_intro_definition=(is_formal_def and pos_boost > 0.0),
            max_title_boost=max_title_boost,
        )
        ex_penalty = example_list_penalty if _is_example_list_sentence(sentence) else 0.0
        cand_tokens = _get_content_tokens(sentence)
        if (
            not _is_bullet_sentence(sentence)
            and not is_formal_def
            and not is_concept_exp
            and not (is_qa_document and _is_review_question(sentence))
            and len(cand_tokens) <= 2
            and not (cand_tokens & terms_set)
        ):
            ex_penalty += 0.25 if is_short_mode else 0.18
        if _is_standalone_quotation(sentence):
            ex_penalty += 0.25 if is_short_mode else 0.18
        if not is_qa_document and _is_review_question(sentence):
            ex_penalty += 0.45 if is_short_mode else 0.25
        if section_by_index is not None and _is_generic_section_leadin(sentence):
            cand_sec = section_by_index.get(idx, 0)
            if any(other_idx > idx for other_idx in section_explanatory_indices.get(cand_sec, ())):
                ex_penalty += 0.12 if is_short_mode else 0.10
        is_title_aligned_def = bool(is_formal_def and title_boost > 0.0 and ex_penalty == 0.0)
        scored_pool.append(
            (
                item,
                base_tfidf,
                pos_boost,
                def_boost,
                concept_boost + title_boost,
                ex_penalty,
                cand_tokens,
                is_title_aligned_def,
            )
        )

    # Apply initial missing-context and example-list penalties when ranking the first slot
    scored_pool.sort(
        key=lambda entry: (
            -(
                entry[1]
                * max(0.1, 1.0 + entry[2] + entry[3] + entry[4] - entry[5])
                * (
                    max(0.1, 1.0 - pronoun_penalty)
                    if pronoun_penalty > 0.0
                    and _is_context_dependent_sentence(entry[0].get("sentence", ""))
                    else 1.0
                )
            ),
            int(entry[0].get("index", 0)),
        )
    )

    first_index = int(scored_pool[0][0].get("index", 0))
    first_is_title_def = scored_pool[0][7]
    selected_by_index: dict[int, set[str]] = {first_index: scored_pool[0][6]}
    total_eligible_sections = (
        len({section_by_index.get(int(item.get("index", 0)), 0) for item in candidates})
        if section_by_index is not None
        else 0
    )
    covered_sections: set[int] = (
        {section_by_index.get(first_index, 0)} if section_by_index is not None else set()
    )
    section_counts: Counter[int] = Counter(covered_sections)
    covered_title_sections: set[int] = (
        {section_by_index.get(first_index, 0)}
        if (section_by_index is not None and first_is_title_def)
        else set()
    )
    selected_items: list[dict] = [scored_pool[0][0]]
    selected_token_sets: list[set[str]] = [scored_pool[0][6]]
    remaining = scored_pool[1:]

    while remaining and len(selected_items) < count:
        best_pos = 0
        best_adjusted = float("-inf")
        best_index = int(remaining[0][0].get("index", 0))

        for pos, (
            item,
            base_tfidf,
            pos_boost,
            def_boost,
            extra_boost,
            ex_penalty,
            cand_tokens,
            is_title_aligned_def,
        ) in enumerate(remaining):
            item_index = int(item.get("index", 0))
            uncovered_bonus = 0.0
            cand_section = section_by_index.get(item_index, 0) if section_by_index is not None else 0
            if section_boost > 0.0 and section_by_index is not None:
                if cand_section not in covered_sections:
                    uncovered_bonus = section_boost
                elif is_title_aligned_def and cand_section not in covered_title_sections:
                    uncovered_bonus = section_boost

            # Cap combined definition + section bonus additively so TF-IDF stays primary.
            combined_topic_boost = min(max_def_section_boost, def_boost + uncovered_bonus)
            base_sel_score = base_tfidf * max(
                0.1, 1.0 + pos_boost + combined_topic_boost + extra_boost - ex_penalty
            )

            max_sim = max(
                _jaccard_similarity(cand_tokens, sel_tokens)
                for sel_tokens in selected_token_sets
            )
            adjusted_score = base_sel_score * (1.0 - diversity_weight * max_sim)

            # Gently dampen over-represented non-definition sentences while other sections remain uncovered.
            if (
                section_boost > 0.0
                and section_by_index is not None
                and len(covered_sections) < total_eligible_sections
                and section_counts[cand_section] >= 2
                and def_boost == 0.0
                and not (is_title_aligned_def and cand_section not in covered_title_sections)
            ):
                adjusted_score *= max(0.75, 1.0 - 0.08 * (section_counts[cand_section] - 1))

            if pronoun_penalty > 0.0:
                sent_text = item.get("sentence", "")
                if _starts_with_context_pronoun(sent_text):
                    prev_tokens = selected_by_index.get(item_index - 1)
                    has_relevant_context = bool(prev_tokens and (cand_tokens & prev_tokens))
                    if not has_relevant_context:
                        adjusted_score *= max(0.1, 1.0 - pronoun_penalty)
                elif _has_mid_context_dependency(sent_text):
                    if (item_index - 1) not in selected_by_index:
                        adjusted_score *= max(0.1, 1.0 - pronoun_penalty)

            if adjusted_score > best_adjusted or (
                adjusted_score == best_adjusted and item_index < best_index
            ):
                best_adjusted = adjusted_score
                best_pos = pos
                best_index = item_index

        chosen_item, _, _, _, _, _, chosen_tokens, chosen_is_title_def = remaining.pop(best_pos)
        chosen_index = int(chosen_item.get("index", 0))
        selected_items.append(chosen_item)
        selected_token_sets.append(chosen_tokens)
        selected_by_index[chosen_index] = chosen_tokens
        if section_by_index is not None:
            chosen_section = section_by_index.get(chosen_index, 0)
            covered_sections.add(chosen_section)
            section_counts[chosen_section] += 1
            if chosen_is_title_def:
                covered_title_sections.add(chosen_section)

    return sort_sentences_by_original_order(selected_items)


def _infer_total_sentences(ranked_sentences: list[dict], total_sentences: int | None) -> int:
    """Use explicit total_sentences when provided, otherwise infer from max index."""
    if total_sentences is not None and total_sentences > 0:
        return total_sentences
    max_index = max((int(item.get("index", 0)) for item in ranked_sentences), default=0)
    return max(len(ranked_sentences), max_index + 1)


def _calculate_sentence_count(
    total_sentences: int,
    ratio: float,
    min_count: int,
    max_count: int,
) -> int:
    """
    Deterministically calculate how many sentences to select for a summary.

    Clamps the ratio-based count between min_count and max_count, and never
    exceeds total_sentences.
    """
    if total_sentences <= 0:
        raise ValueError("total_sentences must be greater than zero.")

    target = round(total_sentences * ratio)
    clamped = max(min_count, min(max_count, target))
    return min(total_sentences, clamped)


def select_top_sentences(ranked_sentences: list[dict], count: int) -> list[dict]:
    """
    Select the top `count` unique ranked sentences and restore original document order.

    Args:
        ranked_sentences: Ranked sentence dictionaries from sentence_ranker.rank_sentences().
        count: Number of unique sentences to select (must be >= 1).

    Returns:
        Selected sentence dictionaries sorted by original 'index' ascending.

    Raises:
        ValueError: If ranked_sentences is empty or count < 1.
    """
    if count < 1:
        raise ValueError("Selection count must be at least 1.")

    unique_ranked = _deduplicate_ranked_sentences(ranked_sentences)
    selected = unique_ranked[:count]
    return sort_sentences_by_original_order(selected)


def _strip_leading_bullet(sentence: str) -> str:
    """Remove a leading bullet marker ('• ', '- ', or '* ') without altering inner hyphens."""
    cleaned = sentence.strip()
    for prefix in ("• ", "- ", "* "):
        if cleaned.startswith(prefix):
            return cleaned[len(prefix):].strip()
    return cleaned


def _format_bullet_line(sentence: str) -> str:
    """Format a sentence as a clean single bullet point without duplicating prefixes."""
    cleaned = sentence.strip()
    if cleaned.startswith("- "):
        cleaned = cleaned[2:].strip()
    elif cleaned.startswith("• "):
        cleaned = cleaned[2:].strip()
    return f"- {cleaned}"


def _short_sentence_count(total_unique: int) -> int:
    """Return the deterministic sentence count for a short summary (small docs C <= 15)."""
    return _calculate_sentence_count(
        total_sentences=total_unique,
        ratio=0.3,
        min_count=1,
        max_count=5,
    )


def _count_quality_candidates(
    candidates: list[dict],
    section_by_index: dict[int, int] | None,
    core_terms: set[str] | None,
) -> int:
    """
    Count high-quality educational candidates (Q) without double-counting exclusions.

    Excludes:
    - Example-list sentences (_is_example_list_sentence).
    - Standalone quotations (_is_standalone_quotation).
    - Review questions in non-Q&A documents (question_ratio < 0.40).
    - Generic section lead-ins only when a following explanatory candidate exists
      in the same section.
    - Low-information non-bullet, non-definition/non-explanation sentences with
      <= 2 content tokens and zero overlap with core_terms.
    """
    if not candidates:
        return 0

    terms_set = core_terms or set()
    question_ratio = (
        sum(1 for item in candidates if _is_review_question(item.get("sentence", "")))
        / len(candidates)
    )
    is_qa_document = question_ratio >= 0.40

    section_explanatory_indices: dict[int, list[int]] = {}
    if section_by_index is not None:
        for item in candidates:
            s_text = item.get("sentence", "")
            if _is_formal_definition_sentence(s_text) or _is_concept_explanation_sentence(s_text):
                s_idx = int(item.get("index", 0))
                s_sec = section_by_index.get(s_idx, 0)
                section_explanatory_indices.setdefault(s_sec, []).append(s_idx)

    quality_count = 0
    for item in candidates:
        sentence = item.get("sentence", "")
        idx = int(item.get("index", 0))

        if _is_example_list_sentence(sentence):
            continue
        if _is_standalone_quotation(sentence):
            continue
        if (not is_qa_document) and _is_review_question(sentence):
            continue
        if _is_generic_section_leadin(sentence) and section_by_index is not None:
            sec_id = section_by_index.get(idx, 0)
            if any(exp_idx > idx for exp_idx in section_explanatory_indices.get(sec_id, [])):
                continue

        is_definition_or_explanation = (
            _is_formal_definition_sentence(sentence)
            or _is_concept_explanation_sentence(sentence)
        )
        is_bullet = _is_bullet_sentence(sentence)
        is_qa_question = is_qa_document and _is_review_question(sentence)

        if not (is_definition_or_explanation or is_bullet or is_qa_question):
            content_tokens = _get_content_tokens(sentence)
            if len(content_tokens) <= 2 and not (content_tokens & terms_set):
                continue

        quality_count += 1

    return quality_count


def _calculate_dynamic_short_count(
    total_candidates: int,
    quality_candidates: int,
    eligible_sections: int,
) -> int:
    """
    Calculate dynamic short-summary sentence count from candidate count (C),
    quality candidates (Q), and eligible section count (S).

    Preserves existing behavior for C <= 15; scales logarithmically up to 8 for C > 15
    with a bounded +1 section nudge for multi-section documents.
    """
    if total_candidates <= 0:
        raise ValueError("total_candidates must be greater than zero.")

    if total_candidates <= 15:
        return _short_sentence_count(total_candidates)

    effective_size = max(1, round(0.5 * total_candidates + 0.5 * quality_candidates))
    base_short = round(4.5 + math.log2(effective_size / 15.0))
    short_count = base_short
    if eligible_sections >= 6 and quality_candidates >= eligible_sections and base_short < 6:
        short_count = base_short + 1

    return max(1, min(8, total_candidates, short_count))


def _calculate_dynamic_detailed_count(
    total_candidates: int,
    quality_candidates: int,
    eligible_sections: int,
    short_count: int,
) -> int:
    """
    Calculate dynamic detailed-summary sentence count from candidate count (C),
    quality candidates (Q), eligible section count (S), and short_count.

    Preserves existing behavior for C <= 15; scales logarithmically up to 25 for C > 15
    with a quality cap and guarantees detailed_count > short_count whenever C >= 2.
    """
    if total_candidates <= 0:
        raise ValueError("total_candidates must be greater than zero.")

    if total_candidates <= 15:
        detailed_count = _calculate_sentence_count(
            total_sentences=total_candidates,
            ratio=0.6,
            min_count=5,
            max_count=15,
        )
        if total_candidates >= 2 and detailed_count <= short_count:
            detailed_count = min(total_candidates, short_count + 1)
        return detailed_count

    effective_size = max(1, round(0.5 * total_candidates + 0.5 * quality_candidates))
    base_detailed = round(9.0 + 5.0 * math.log2(effective_size / 15.0))
    quality_cap = max(short_count + 1, quality_candidates + 2)
    capped = min(base_detailed, quality_cap)
    detailed_count = max(5, min(25, total_candidates, capped))

    if total_candidates >= 2 and detailed_count <= short_count:
        detailed_count = min(total_candidates, short_count + 1)

    return detailed_count


def generate_short_summary(
    ranked_sentences: list[dict],
    total_sentences: int | None = None,
) -> str:
    """
    Generate a concise extractive short summary with dynamic length (1–8 sentences).

    Applies context awareness, introductory boost (up to +10%), definition
    boost (+12%), section awareness, and iterative MMR topic diversity
    (weight=0.30), while preserving chronological order.
    """
    section_by_index = _map_sentence_sections(ranked_sentences)
    core_terms, core_bigrams = _extract_core_concepts(ranked_sentences)
    title_terms = _extract_document_title_terms(ranked_sentences)
    candidates = _prepare_summary_candidates(ranked_sentences)
    eligible_sections = {
        section_by_index.get(int(item.get("index", 0)), 0) for item in candidates
    }
    effective_section_boost = 0.08 if len(eligible_sections) >= 2 else 0.0

    doc_sentence_count = _infer_total_sentences(ranked_sentences, total_sentences)
    quality_candidates = _count_quality_candidates(candidates, section_by_index, core_terms)
    short_count = _calculate_dynamic_short_count(
        total_candidates=len(candidates),
        quality_candidates=quality_candidates,
        eligible_sections=len(eligible_sections),
    )
    selected = _select_diverse_sentences(
        candidates,
        count=short_count,
        total_sentences=doc_sentence_count,
        pronoun_penalty=0.25,
        max_position_boost=0.10,
        definition_boost=0.12,
        diversity_weight=0.30,
        section_by_index=section_by_index,
        section_boost=effective_section_boost,
        max_def_section_boost=0.15,
        core_terms=core_terms,
        core_bigrams=core_bigrams,
        max_concept_boost=0.12,
        title_terms=title_terms,
        max_title_boost=0.08,
        example_list_penalty=0.10,
        explanation_boost=0.03,
        explanation_concept_boost=False,
    )
    return "\n".join(_strip_leading_bullet(item["sentence"]) for item in selected)


def generate_detailed_summary(
    ranked_sentences: list[dict],
    total_sentences: int | None = None,
) -> str:
    """
    Generate a fuller extractive detailed summary with dynamic length (up to 25 sentences).

    Uses lighter adjustments (context -10%, position +5%, definition +8%, MMR
    diversity weight=0.15) so useful supporting details are preserved in order.
    """
    section_by_index = _map_sentence_sections(ranked_sentences)
    core_terms, core_bigrams = _extract_core_concepts(ranked_sentences)
    title_terms = _extract_document_title_terms(ranked_sentences)
    candidates = _prepare_summary_candidates(ranked_sentences)
    total_candidates = len(candidates)
    eligible_sections = {
        section_by_index.get(int(item.get("index", 0)), 0) for item in candidates
    }
    effective_section_boost = 0.05 if len(eligible_sections) >= 2 else 0.0

    doc_sentence_count = _infer_total_sentences(ranked_sentences, total_sentences)
    quality_candidates = _count_quality_candidates(candidates, section_by_index, core_terms)

    short_count = _calculate_dynamic_short_count(
        total_candidates=total_candidates,
        quality_candidates=quality_candidates,
        eligible_sections=len(eligible_sections),
    )
    detailed_count = _calculate_dynamic_detailed_count(
        total_candidates=total_candidates,
        quality_candidates=quality_candidates,
        eligible_sections=len(eligible_sections),
        short_count=short_count,
    )

    selected = _select_diverse_sentences(
        candidates,
        count=detailed_count,
        total_sentences=doc_sentence_count,
        pronoun_penalty=0.10,
        max_position_boost=0.05,
        definition_boost=0.08,
        diversity_weight=0.15,
        section_by_index=section_by_index,
        section_boost=effective_section_boost,
        max_def_section_boost=0.10,
        core_terms=core_terms,
        core_bigrams=core_bigrams,
        max_concept_boost=0.10,
        title_terms=title_terms,
        max_title_boost=0.08,
        example_list_penalty=0.08,
        explanation_boost=0.08,
        explanation_concept_boost=True,
    )
    return "\n".join(_format_bullet_line(item["sentence"]) for item in selected)


def summarize_text(clean_text: str) -> dict:
    """
    Run the complete NLP extractive summarization pipeline on preprocessed text.

    Pipeline:
        clean_text -> Day 1 (sentence_processor) -> Day 2 (word_importance)
        -> Day 3 (sentence_ranker) -> Day 4 (short & detailed summaries).

    Args:
        clean_text: Cleaned study notes string from preprocessor.preprocess_text().

    Returns:
        Dictionary containing:
            - short_summary (str): Concise extractive summary in original order.
            - detailed_summary (str): Bulleted detailed summary in original order.
            - total_sentences (int): Total sentences detected before deduplication.
            - unique_sentences (int): Unique sentences available for selection.
            - short_sentence_count (int): Number of sentences in short_summary.
            - detailed_sentence_count (int): Number of sentences in detailed_summary.

    Raises:
        ValueError: If clean_text is empty or produces no valid sentences.
    """
    if not clean_text or not clean_text.strip():
        raise ValueError("Cannot summarize empty text.")

    analyzed_sentences = analyze_sentences(clean_text)
    word_importance_result = calculate_word_importance(analyzed_sentences)
    ranked_sentences = rank_sentences(word_importance_result)
    unique_ranked = _deduplicate_ranked_sentences(ranked_sentences)

    total_sentences = len(analyzed_sentences)
    short_summary = generate_short_summary(unique_ranked, total_sentences=total_sentences)
    detailed_summary = generate_detailed_summary(unique_ranked, total_sentences=total_sentences)

    return {
        "short_summary": short_summary,
        "detailed_summary": detailed_summary,
        "total_sentences": total_sentences,
        "unique_sentences": len(unique_ranked),
        "short_sentence_count": len(short_summary.splitlines()),
        "detailed_sentence_count": len(detailed_summary.splitlines()),
    }
