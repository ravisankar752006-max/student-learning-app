"""Day 3 NLP service: TF-IDF sentence scoring, ranking, and order restoration."""


def score_sentence(tfidf_scores: dict[str, float]) -> float:
    """
    Calculate the importance score of a single sentence by summing its word TF-IDF scores.

    Maintains full floating-point precision and returns 0.0 for empty dictionaries.

    Args:
        tfidf_scores: Dictionary mapping words in one sentence to their TF-IDF scores.

    Returns:
        Full-precision sentence importance score as a float.
    """
    if not tfidf_scores:
        return 0.0

    return float(sum(tfidf_scores.values()))


def rank_sentences(word_importance_result: dict) -> list[dict]:
    """
    Score all sentences and rank them from highest to lowest score.

    Uses the original sentence index (ascending) as a deterministic tie-breaker
    when two sentences have the exact same score.

    Args:
        word_importance_result: Output dictionary from
            word_importance.calculate_word_importance().

    Returns:
        List of dictionaries ordered by rank (1 = highest score), each containing:
            - rank (int): 1-based importance rank.
            - index (int): Original 0-based sentence position.
            - sentence (str): Original readable sentence text.
            - score (float): Full-precision sentence TF-IDF score.

    Raises:
        ValueError: If word_importance_result is missing or has no sentences.
    """
    if not isinstance(word_importance_result, dict):
        raise ValueError("word_importance_result must be a dictionary.")

    sentence_tfidf = word_importance_result.get("sentence_tfidf")
    if not sentence_tfidf:
        raise ValueError(
            "Cannot rank sentences: 'sentence_tfidf' is missing or empty."
        )

    scored_sentences = []
    for item in sentence_tfidf:
        scored_sentences.append(
            {
                "index": item["index"],
                "sentence": item["sentence"],
                "score": score_sentence(item.get("tfidf_scores", {})),
            }
        )

    scored_sentences.sort(key=lambda item: (-item["score"], item["index"]))

    ranked_sentences = []
    for rank, item in enumerate(scored_sentences, start=1):
        ranked_sentences.append(
            {
                "rank": rank,
                "index": item["index"],
                "sentence": item["sentence"],
                "score": item["score"],
            }
        )

    return ranked_sentences


def sort_sentences_by_original_order(sentences: list[dict]) -> list[dict]:
    """
    Restore the original document order for a list of ranked sentence dictionaries.

    Args:
        sentences: Subset (or full list) of ranked sentence dicts containing 'index'.

    Returns:
        New list sorted in ascending order of original sentence 'index'.
    """
    if not sentences:
        return []

    return sorted(sentences, key=lambda item: item["index"])
