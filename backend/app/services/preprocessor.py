"""Text preprocessing service to clean extracted study notes."""

import re

_STANDALONE_NUMBER_RE = re.compile(r"^\d+(?:\.\d+)*[.)]?$")
_NUMBERED_PREFIX_RE = re.compile(r"^(\d+(?:\.\d+)*[.)])\s+(.+)$")
_BULLET_RE = re.compile(r"^(?:[-*•])\s+\S+")
_SECTION_LABEL_RE = re.compile(r"^(?:page|chapter|section|unit|module|topic)\s+\d+\s*:", re.IGNORECASE)
_ABBREVIATION_ENDINGS = ("e.g.", "i.e.", "etc.", "vs.", "dr.", "mr.", "mrs.", "ms.", "prof.", "fig.", "no.")
_TRAILING_CLOSERS = "\"'\u201d\u2019)]"
_CONNECTOR_WORDS = {
    "a", "an", "and", "as", "at", "by", "for", "from", "in",
    "into", "of", "on", "or", "the", "to", "with",
}


def _is_standalone_number(line: str) -> bool:
    """Return True if a line contains only a section/list number like '1.' or '2)'."""
    return bool(_STANDALONE_NUMBER_RE.match(line))


def _is_bullet_line(line: str) -> bool:
    """Return True if a line starts with a bullet point marker."""
    return bool(_BULLET_RE.match(line))


def _is_title_case_heading(text: str) -> bool:
    """Return True if text is a short Title Case or ALL CAPS heading."""
    words = text.split()
    if not (1 <= len(words) <= 10):
        return False

    significant = [
        word.strip("()[]{}\"'")
        for word in words
        if word.strip("()[]{}\"'").lower() not in _CONNECTOR_WORDS
    ]
    if not significant:
        return False

    return all(word[0].isupper() or word[0].isdigit() for word in significant if word)


def _is_heading_line(line: str) -> bool:
    """Return True if a line looks like a document or section heading."""
    if not line or _is_bullet_line(line):
        return False

    if line.endswith(":"):
        return True

    if _SECTION_LABEL_RE.match(line):
        return True

    if line[-1] in {",", ";", "-", ".", "!", "?"}:
        return False

    numbered_match = _NUMBERED_PREFIX_RE.match(line)
    if numbered_match:
        heading_body = numbered_match.group(2).strip()
        words = heading_body.split()
        last_word = words[-1].strip("()[]{}\"'").lower() if words else ""
        if _is_title_case_heading(heading_body):
            return True
        return len(words) <= 8 and last_word not in _CONNECTOR_WORDS

    return _is_title_case_heading(line)


def _ends_with_sentence_punctuation(line: str) -> bool:
    """Return True if a line ends a sentence (including before closing quotes/brackets)."""
    trimmed = line.rstrip(_TRAILING_CLOSERS)
    if not trimmed or trimmed[-1] not in {".", "!", "?"}:
        return False

    lowered = trimmed.lower()
    return not any(lowered.endswith(abbr) for abbr in _ABBREVIATION_ENDINGS)


def _should_merge_with_next(current: str, next_line: str) -> bool:
    """Decide whether a visual line break should be unwrapped into the next line."""
    if _is_standalone_number(current):
        return True

    if _is_standalone_number(next_line) or _is_bullet_line(next_line) or _is_heading_line(next_line):
        return False

    if _ends_with_sentence_punctuation(current):
        if current[-1] in _TRAILING_CLOSERS and next_line[0].islower():
            return True
        return False

    if current.endswith((",", ";", "-")):
        return True

    if next_line[0].islower():
        return True

    if _is_bullet_line(current):
        last_word = current.split()[-1].strip("()[]{}\"'").lower()
        return last_word in _CONNECTOR_WORDS

    if _is_heading_line(current):
        return False

    return True


def _attach_standalone_numbers(lines: list[str]) -> list[str]:
    """Attach standalone numbered markers (e.g., '1.') to the following non-empty line."""
    merged: list[str] = []
    index = 0

    while index < len(lines):
        current = lines[index]
        if _is_standalone_number(current):
            next_index = index + 1
            while next_index < len(lines) and not lines[next_index]:
                next_index += 1
            if next_index < len(lines):
                merged.append(f"{current} {lines[next_index]}")
                index = next_index + 1
                continue
            # Ignore trailing standalone number with no following text.
            index += 1
            continue

        merged.append(current)
        index += 1

    return merged


def _reconstruct_wrapped_lines(cleaned_lines: list[str]) -> list[str]:
    """Rejoin mid-sentence PDF line wraps while preserving paragraphs, headings, and bullets."""
    lines = _attach_standalone_numbers(cleaned_lines)
    reconstructed: list[str] = []

    for line in lines:
        if not line:
            if reconstructed and reconstructed[-1] != "":
                reconstructed.append("")
            continue

        if reconstructed and reconstructed[-1] != "" and _should_merge_with_next(reconstructed[-1], line):
            reconstructed[-1] = f"{reconstructed[-1]} {line}"
        else:
            reconstructed.append(line)

    return reconstructed


def preprocess_text(raw_text: str) -> str:
    """
    Clean raw extracted text while reconstructing broken PDF line wraps.

    Cleaning steps:
    1. Normalize Windows/Mac line endings to '\n'.
    2. Collapse extra spaces/tabs inside each line into a single space.
    3. Attach standalone numbered markers and unwrap mid-sentence line breaks
       while preserving paragraphs, headings, and bullet points.
    4. Collapse 3 or more consecutive newlines into 2 newlines (one blank line).
    5. Strip leading and trailing whitespace from the final text.

    Args:
        raw_text: Uncleaned text extracted from a PDF or TXT file.

    Returns:
        Cleaned, readable text ready for summarization.

    Raises:
        ValueError: If the input text is empty or becomes empty after cleaning.
    """
    if not raw_text or not raw_text.strip():
        raise ValueError("Cannot preprocess empty text.")

    # Normalize line endings so Windows (\r\n) and old Mac (\r) behave consistently.
    normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")

    # Clean horizontal whitespace on every line first.
    cleaned_lines = [
        re.sub(r"[ \t]+", " ", line).strip()
        for line in normalized.split("\n")
    ]

    # Reconstruct sentences broken by visual PDF line wraps.
    reconstructed_lines = _reconstruct_wrapped_lines(cleaned_lines)
    cleaned_text = "\n".join(reconstructed_lines)

    # Reduce 3+ consecutive newlines down to 2 newlines so paragraphs stay separated
    # without leaving huge blank gaps.
    cleaned_text = re.sub(r"\n{3,}", "\n\n", cleaned_text)

    cleaned_text = cleaned_text.strip()

    if not cleaned_text:
        raise ValueError("No meaningful text remained after preprocessing.")

    return cleaned_text
