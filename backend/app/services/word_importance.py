"""Day 2 NLP service: TF, IDF, and TF-IDF word importance calculations."""

from collections import Counter
import math

# Lightweight grammatical stop words excluded during TF-IDF scoring.
# Preserves negations (not, no, never, without), quantitative/relational terms
# (more, less, two, between), and technical terms/abbreviations.
ENGLISH_STOP_WORDS: frozenset[str] = frozenset({
    "a", "an", "the",
    "is", "are", "was", "were", "be", "been", "being", "am",
    "has", "have", "had", "do", "does", "did",
    "may", "can", "could", "will", "would", "shall", "should", "might", "must",
    "and", "or", "but", "nor", "so", "yet",
    "in", "on", "at", "to", "for", "of", "from", "by", "with", "as", "into",
    "through", "within", "across", "than", "that", "which", "who",
    "whom", "whose", "what", "where", "when", "why", "how",
    "this", "these", "those", "it", "its", "they", "them", "their",
    "he", "she", "we", "you", "i", "such", "also",
})


def _filter_stop_words(tokens: list[str]) -> list[str]:
    """Return a new list of tokens excluding common grammatical stop words."""
    return [token for token in tokens if token.lower() not in ENGLISH_STOP_WORDS]


def calculate_tf(tokens: list[str]) -> dict[str, float]:
    """
    Calculate Term Frequency (TF) for each unique word in a single sentence.

    TF(word, sentence) = (count of word in sentence) / (total words in sentence).
    Returns an empty dictionary when a sentence has no tokens.

    Args:
        tokens: List of normalized word tokens from one sentence.

    Returns:
        Dictionary mapping each unique word to its full-precision TF score.
    """
    if not tokens:
        return {}

    total_tokens = len(tokens)
    word_counts = Counter(tokens)

    return {word: count / total_tokens for word, count in word_counts.items()}


def calculate_idf(analyzed_sentences: list[dict]) -> dict[str, float]:
    """
    Calculate smooth Inverse Document Frequency (IDF) across all sentences.

    Formula:
        IDF(word) = ln((total_sentences + 1) / (doc_freq + 1)) + 1.0

    Args:
        analyzed_sentences: Output list from sentence_processor.analyze_sentences().

    Returns:
        Dictionary mapping each unique word to its full-precision IDF score.

    Raises:
        ValueError: If analyzed_sentences is empty or all sentences contain no tokens.
    """
    if not analyzed_sentences:
        raise ValueError("Cannot calculate IDF for an empty sentence list.")

    total_sentences = len(analyzed_sentences)
    document_frequencies: Counter[str] = Counter()

    for item in analyzed_sentences:
        tokens = _filter_stop_words(item.get("tokens", []))
        for word in set(tokens):
            document_frequencies[word] += 1

    if not document_frequencies:
        raise ValueError("Cannot calculate IDF because all sentences contain no tokens.")

    return {
        word: math.log((total_sentences + 1) / (doc_freq + 1)) + 1.0
        for word, doc_freq in document_frequencies.items()
    }


def calculate_word_importance(analyzed_sentences: list[dict]) -> dict:
    """
    Calculate TF-IDF word importance scores from Day 1 analyzed sentences.

    Maintains full floating-point precision for all calculated scores and handles
    individual sentences with empty token lists safely.

    Args:
        analyzed_sentences: List of sentence dicts with 'index', 'sentence', and 'tokens'.

    Returns:
        Dictionary containing:
            - total_sentences (int): Total number of input sentences.
            - idf_scores (dict[str, float]): Full-precision IDF score per word.
            - sentence_tfidf (list[dict]): Per-sentence TF-IDF dictionaries in order.
            - word_scores (list[tuple[str, float]]): Words sorted by peak TF-IDF score.

    Raises:
        ValueError: If analyzed_sentences is empty or all sentences contain no tokens.
    """
    if not analyzed_sentences:
        raise ValueError("Cannot calculate word importance for an empty sentence list.")

    idf_scores = calculate_idf(analyzed_sentences)

    sentence_tfidf: list[dict] = []
    peak_word_scores: dict[str, float] = {}

    for item in analyzed_sentences:
        tokens = _filter_stop_words(item.get("tokens", []))
        tf_scores = calculate_tf(tokens)
        tfidf_scores = {
            word: tf_value * idf_scores[word]
            for word, tf_value in tf_scores.items()
        }

        for word, score in tfidf_scores.items():
            if score > peak_word_scores.get(word, 0.0):
                peak_word_scores[word] = score

        sentence_tfidf.append(
            {
                "index": item["index"],
                "sentence": item["sentence"],
                "tfidf_scores": tfidf_scores,
            }
        )

    sorted_word_scores = sorted(
        peak_word_scores.items(),
        key=lambda pair: (-pair[1], pair[0]),
    )

    return {
        "total_sentences": len(analyzed_sentences),
        "idf_scores": idf_scores,
        "sentence_tfidf": sentence_tfidf,
        "word_scores": sorted_word_scores,
    }
