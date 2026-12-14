"""Day 1 NLP service: sentence tokenization, word tokenization, and text normalization."""

import re

# Common abbreviations in study notes that contain periods but do not end a sentence.
_COMMON_ABBREVIATIONS = (
    "e.g.",
    "i.e.",
    "etc.",
    "vs.",
    "dr.",
    "mr.",
    "mrs.",
    "ms.",
    "prof.",
    "fig.",
    "no.",
)

_DOT_PLACEHOLDER = "<DOT>"
_STANDALONE_NUMBER_RE = re.compile(r"^\d+(?:\.\d+)*[.)]?$")
_SENTENCE_SPLIT_RE = re.compile(
    r"(?<=[.!?])\s+|(?<=[.!?][\"'\u201d\u2019)\]])\s+(?=[A-Z0-9\"\u201c'\u2018(])"
)


def _protect_non_sentence_periods(text: str) -> str:
    """Replace periods in decimals and common abbreviations with a temporary marker."""
    # Protect decimal numbers such as 3.14 or 7.4.
    protected = re.sub(r"(\d)\.(\d)", rf"\1{_DOT_PLACEHOLDER}\2", text)

    # Protect leading section/list numbers such as '1. ' or '2.1. ' at line start.
    protected = re.sub(
        r"^(\d+(?:\.\d+)*)\.(?=\s)",
        rf"\1{_DOT_PLACEHOLDER}",
        protected,
    )

    # Protect common abbreviations (case-insensitive) when matched as whole tokens.
    for abbr in _COMMON_ABBREVIATIONS:
        escaped = re.escape(abbr)
        pattern = rf"(?i)(?<!\w){escaped}(?!\w)"
        protected = re.sub(
            pattern,
            lambda match: match.group(0).replace(".", _DOT_PLACEHOLDER),
            protected,
        )

    return protected


def split_into_sentences(clean_text: str) -> list[str]:
    """
    Split preprocessed study text into an ordered list of sentences.

    Handles both prose sentences ending in '.', '!', or '?' and
    newline-separated headings or bullet points commonly found in study notes.

    Args:
        clean_text: Cleaned text string returned by preprocessor.preprocess_text().

    Returns:
        Ordered list of readable sentences/lines with original casing and punctuation.

    Raises:
        ValueError: If clean_text is empty or contains no usable sentences.
    """
    if not clean_text or not clean_text.strip():
        raise ValueError("Cannot tokenize empty text into sentences.")

    sentences: list[str] = []

    for raw_line in clean_text.split("\n"):
        line = raw_line.strip()
        if not line:
            continue

        protected_line = _protect_non_sentence_periods(line)
        parts = _SENTENCE_SPLIT_RE.split(protected_line)

        for part in parts:
            restored = part.replace(_DOT_PLACEHOLDER, ".").strip()
            if restored and not _STANDALONE_NUMBER_RE.match(restored):
                sentences.append(restored)

    if not sentences:
        raise ValueError("No valid sentences found in the provided text.")

    return sentences


def tokenize_and_normalize_words(sentence: str) -> list[str]:
    """
    Convert a sentence into normalized lowercase word tokens.

    Punctuation is removed while alphanumeric study terms (e.g., 'h2o', 'co2')
    are preserved.

    Args:
        sentence: A single sentence string.

    Returns:
        List of lowercase word tokens.
    """
    if not sentence or not sentence.strip():
        return []

    return re.findall(r"[a-z0-9]+", sentence.lower())


def analyze_sentences(clean_text: str) -> list[dict]:
    """
    Tokenize cleaned text into sentences paired with normalized word tokens.

    Args:
        clean_text: Cleaned text string returned by Phase 2 preprocessing.

    Returns:
        List of dictionaries, each containing:
            - index (int): Sentence position starting at 0.
            - sentence (str): Original readable sentence for future display.
            - tokens (list[str]): Normalized lowercase words for future scoring.
    """
    sentences = split_into_sentences(clean_text)

    analyzed = []
    for index, sentence in enumerate(sentences):
        analyzed.append(
            {
                "index": index,
                "sentence": sentence,
                "tokens": tokenize_and_normalize_words(sentence),
            }
        )

    return analyzed
