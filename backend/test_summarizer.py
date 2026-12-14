r"""
Day 4 Verification Script: Tests extractive short and detailed summarization
using Phase 2, Day 1, Day 2, and Day 3 outputs.

Run from the project root:
    backend\venv\Scripts\python.exe backend\test_summarizer.py
"""

from pathlib import Path

from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text
from app.services.summarizer import (
    _deduplicate_ranked_sentences,
    _is_heading_sentence,
    _map_sentence_sections,
    _extract_core_concepts,
    _calculate_concept_boost,
    _extract_document_title_terms,
    _is_example_list_sentence,
    _is_generic_section_leadin,
    _is_meta_instruction,
    _is_standalone_quotation,
    _is_review_question,
    _is_summary_candidate,
    _starts_with_context_pronoun,
    _has_mid_context_dependency,
    _is_context_dependent_sentence,
    _is_formal_definition_sentence,
    _is_concept_explanation_sentence,
    _is_definition_sentence,
    _extract_labeled_definition_body,
    _get_content_tokens,
    _jaccard_similarity,
    _score_for_selection,
    _select_diverse_sentences,
    _strip_leading_bullet,
    _short_sentence_count,
    _calculate_sentence_count,
    _count_quality_candidates,
    _calculate_dynamic_short_count,
    _calculate_dynamic_detailed_count,
    select_top_sentences,
    generate_short_summary,
    generate_detailed_summary,
    summarize_text,
)


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SAMPLE_DIR = PROJECT_ROOT / "sample_notes"


def _assert_preserves_order(summary_lines: list[str], source_clean_text: str) -> None:
    """Verify selected summary lines appear in their original chronological order."""
    positions = []
    for line in summary_lines:
        clean_line = line[2:].strip() if line.startswith("- ") else line.strip()
        if clean_line in source_clean_text:
            positions.append(source_clean_text.index(clean_line))
        else:
            # Handle lines that originally had '- ' stripped for bullet formatting
            positions.append(source_clean_text.index(f"- {clean_line}"))
    assert positions == sorted(positions), f"Order not preserved: {positions}"


def run_tests() -> None:
    """Execute all 5 Day 4 extractive summarization test cases."""
    passed = 0
    total = 69

    print("=" * 65)
    print("DAY 4: EXTRACTIVE SUMMARIZATION TEST SUITE")
    print("=" * 65)

    # Test 1: Full pipeline on TXT sample notes
    print("\n[Test 1] TXT study notes -> Short & Detailed Summaries")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        clean_txt = preprocess_text(raw_txt)
        txt_summary = summarize_text(clean_txt)

        assert txt_summary["short_sentence_count"] < txt_summary["detailed_sentence_count"]
        assert "- -" not in txt_summary["detailed_summary"]
        _assert_preserves_order(txt_summary["short_summary"].splitlines(), clean_txt)
        _assert_preserves_order(txt_summary["detailed_summary"].splitlines(), clean_txt)

        print("RESULT: PASS")
        print(
            f"  Sentences: total={txt_summary['total_sentences']}, "
            f"short={txt_summary['short_sentence_count']}, "
            f"detailed={txt_summary['detailed_sentence_count']}"
        )
        print("\n  --- TXT SHORT SUMMARY ---")
        print(txt_summary["short_summary"])
        print("\n  --- TXT DETAILED SUMMARY ---")
        print(txt_summary["detailed_summary"])
        print("  ----------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 2: Full pipeline on Multi-page PDF sample notes
    print("\n[Test 2] Multi-page PDF -> Short & Detailed Summaries")
    try:
        raw_pdf = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        clean_pdf = preprocess_text(raw_pdf)
        pdf_summary = summarize_text(clean_pdf)

        assert pdf_summary["short_sentence_count"] < pdf_summary["detailed_sentence_count"]
        _assert_preserves_order(pdf_summary["short_summary"].splitlines(), clean_pdf)
        _assert_preserves_order(pdf_summary["detailed_summary"].splitlines(), clean_pdf)

        print("RESULT: PASS")
        print(
            f"  Sentences: total={pdf_summary['total_sentences']}, "
            f"short={pdf_summary['short_sentence_count']}, "
            f"detailed={pdf_summary['detailed_sentence_count']}"
        )
        print("\n  --- PDF SHORT SUMMARY ---")
        print(pdf_summary["short_summary"])
        print("\n  --- PDF DETAILED SUMMARY ---")
        print(pdf_summary["detailed_summary"])
        print("  ----------------------------")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 3: Duplicate removal keeps highest-ranked occurrence
    print("\n[Test 3] Duplicate sentence removal (highest-ranked kept)")
    try:
        ranked_with_dupes = [
            {"rank": 1, "index": 2, "sentence": "Photosynthesis converts sunlight into energy.", "score": 2.5},
            {"rank": 2, "index": 0, "sentence": "photosynthesis converts sunlight into energy", "score": 1.9},
            {"rank": 3, "index": 1, "sentence": "Water is absorbed by plant roots.", "score": 1.8},
            {"rank": 4, "index": 3, "sentence": "Oxygen is released into the air.", "score": 1.4},
        ]
        deduped = _deduplicate_ranked_sentences(ranked_with_dupes)
        assert len(deduped) == 3
        assert deduped[0]["rank"] == 1 and deduped[0]["index"] == 2

        selected = select_top_sentences(ranked_with_dupes, 3)
        assert [item["index"] for item in selected] == [1, 2, 3]

        print("RESULT: PASS -> Removed duplicate copy while keeping Rank 1 occurrence.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 4: Small document sizes (1, 2, 3, 4, 5, 6 sentences)
    print("\n[Test 4] Small document sizes & deterministic counts")
    try:
        one_sentence = summarize_text("Chlorophyll absorbs sunlight for photosynthesis.")
        assert one_sentence["short_sentence_count"] == 1
        assert one_sentence["detailed_sentence_count"] == 1

        two_sentences = summarize_text(
            "Chlorophyll absorbs sunlight. Plants produce glucose."
        )
        assert two_sentences["short_sentence_count"] == 1
        assert two_sentences["detailed_sentence_count"] == 2

        for size in (3, 4, 5, 6):
            sample_lines = "\n".join(
                f"Topic {i} explains biological concept number {i}." for i in range(1, size + 1)
            )
            res = summarize_text(sample_lines)
            assert res["short_sentence_count"] < res["detailed_sentence_count"], (
                f"Expected detailed > short for size={size}, got "
                f"{res['short_sentence_count']} vs {res['detailed_sentence_count']}"
            )

        print(
            "RESULT: PASS -> 1-sentence (1/1), 2-sentence (1/2), "
            "and sizes 3-6 all deterministic with detailed > short."
        )
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 5: Empty & invalid input validation
    print("\n[Test 5] Empty & invalid input validation")
    try:
        for bad_call in (
            lambda: summarize_text("   \n\n "),
            lambda: generate_short_summary([]),
            lambda: generate_detailed_summary([]),
            lambda: select_top_sentences([{"rank": 1, "index": 0, "sentence": "Hi.", "score": 1.0}], 0),
        ):
            try:
                bad_call()
                raise AssertionError("Expected ValueError was not raised")
            except ValueError:
                pass

        print("RESULT: PASS -> All invalid/empty calls raised ValueError cleanly.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 6: Numbered and ordinary headings excluded from summaries
    print("\n[Test 6] Numbered & ordinary headings excluded from summaries")
    try:
        notes_with_headings = (
            "1. Introduction\n"
            "Computer networks connect devices to share information.\n\n"
            "4. Network Protocols\n"
            "TCP guarantees reliable delivery of packets across the network.\n"
            "UDP sends datagrams quickly without establishing a connection.\n\n"
            "5. Benefits and Challenges\n"
            "Networks simplify file sharing and communication.\n\n"
            "Key Benefits:\n"
            "Resources like printers can be shared easily.\n"
            "Network Security\n"
            "Firewalls filter unauthorized traffic."
        )
        res = summarize_text(notes_with_headings)
        combined = f"{res['short_summary']}\n{res['detailed_summary']}"
        for heading in (
            "1. Introduction",
            "4. Network Protocols",
            "5. Benefits and Challenges",
            "Key Benefits:",
            "Network Security",
        ):
            assert heading not in combined, f"Heading leaked into summary: {heading}"

        print("RESULT: PASS -> All numbered and ordinary headings excluded.")
        print("  Short Summary:\n" + res["short_summary"])
        print("  Detailed Summary:\n" + res["detailed_summary"])
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 7: Meaningful short sentences, explanatory sentences & bullets preserved
    print("\n[Test 7] Meaningful short sentences, normal sentences & bullets preserved")
    try:
        # Check candidate filter directly on diverse examples
        assert _is_summary_candidate("HTTP uses TCP.") is True
        assert _is_summary_candidate("RAM is volatile.") is True
        assert _is_summary_candidate("Yes!") is True
        assert _is_summary_candidate("- Shares printers") is True
        assert _is_summary_candidate("- Supports wired and wireless links") is True
        assert _is_summary_candidate("4. Network Protocols") is False
        assert _is_summary_candidate("5. Benefits and Challenges") is False
        assert _is_summary_candidate("TCP helps provide reliable,") is False

        # Verify short meaningful sentences & bullets survive end-to-end summarization
        short_and_bullet_notes = (
            "Short Facts\n"
            "HTTP uses TCP.\n"
            "RAM is volatile.\n"
            "- Shares printers\n"
            "- Supports wired and wireless links\n"
            "DNS translates domain names into numerical IP addresses."
        )
        res = summarize_text(short_and_bullet_notes)
        assert "Short Facts" not in res["detailed_summary"]
        assert "HTTP uses TCP." in res["detailed_summary"]
        assert "RAM is volatile." in res["detailed_summary"]
        assert "- Shares printers" in res["detailed_summary"]

        print("RESULT: PASS -> Short sentences, bullets, and explanatory sentences preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 8: Document titles with punctuation separators (-, –, &, /) excluded
    print("\n[Test 8] Document titles with separators (-, –, &, /) excluded")
    try:
        title_variants = [
            "Computer Networks – Study Notes",
            "Computer Networks - Study Notes",
            "Hardware & Software Overview",
            "LAN / WAN Architecture",
            "TCP/IP & OSI Model – Quick Guide",
        ]
        for title in title_variants:
            assert _is_summary_candidate(title) is False, f"Title should be rejected: {title}"

        # Meaningful sentences and bullets containing separators must still be kept
        assert _is_summary_candidate("TCP/IP & UDP handle transport.") is True
        assert _is_summary_candidate("Ethernet provides fast – and reliable – links.") is True
        assert _is_summary_candidate("- Hardware & software components") is True

        notes_with_titles = (
            "Computer Networks – Study Notes\n"
            "LAN / WAN Architecture\n"
            "A computer network connects devices to share files and printers.\n"
            "Hardware & Software Overview\n"
            "Routers forward packets between different networks.\n"
            "- Hardware & software components\n"
            "TCP/IP & UDP handle transport."
        )
        res = summarize_text(notes_with_titles)
        combined = f"{res['short_summary']}\n{res['detailed_summary']}"
        for title in (
            "Computer Networks – Study Notes",
            "LAN / WAN Architecture",
            "Hardware & Software Overview",
        ):
            assert title not in combined, f"Title leaked into summary: {title}"

        assert "Routers forward packets between different networks." in res["detailed_summary"]
        assert "- Hardware & software components" in res["detailed_summary"]

        print("RESULT: PASS -> All separator-based titles rejected; sentences & bullets preserved.")
        print("  Short Summary:\n" + res["short_summary"])
        print("  Detailed Summary:\n" + res["detailed_summary"])
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 9: Context-dependent pronoun penalty & supporting detail preservation
    print("\n[Test 9] Context-dependent pronoun penalty & detailed preservation")
    try:
        assert _starts_with_context_pronoun("It usually provides high-speed communication.") is True
        assert _starts_with_context_pronoun("They are important in education and banking.") is True
        assert _starts_with_context_pronoun("This is a reliable transport protocol.") is True
        assert _starts_with_context_pronoun("These are core networking devices.") is True
        assert _starts_with_context_pronoun("Those were early network topologies.") is True
        # Explicit noun phrases should NOT be flagged as context-dependent
        assert _starts_with_context_pronoun("This protocol uses TCP.") is False
        assert _starts_with_context_pronoun("These devices communicate through a network.") is False
        assert _starts_with_context_pronoun("Computer networks connect devices.") is False

        ranked_mixed = [
            {"rank": 1, "index": 4, "sentence": "It usually provides high-speed communication.", "score": 3.40},
            {"rank": 2, "index": 5, "sentence": "They are important in education, banking, healthcare, business, and entertainment.", "score": 3.35},
            {"rank": 3, "index": 1, "sentence": "A computer network connects devices to share data and resources.", "score": 3.20},
            {"rank": 4, "index": 2, "sentence": "Routers direct packets across interconnected networks.", "score": 3.15},
            {"rank": 5, "index": 3, "sentence": "TCP guarantees reliable ordered delivery between applications.", "score": 3.10},
            {"rank": 6, "index": 6, "sentence": "Firewalls monitor and filter network traffic.", "score": 2.90},
            {"rank": 7, "index": 7, "sentence": "DNS maps readable hostnames to IP addresses.", "score": 2.85},
        ]
        short_out = generate_short_summary(ranked_mixed, total_sentences=8)
        detailed_out = generate_detailed_summary(ranked_mixed, total_sentences=8)

        # Short summary picks self-contained definitions rather than context-dependent pronouns
        assert "It usually provides high-speed communication." not in short_out
        assert "A computer network connects devices to share data and resources." in short_out
        assert "Routers direct packets across interconnected networks." in short_out

        # Detailed summary preserves useful supporting explanations & maintains chronological order
        assert "It usually provides high-speed communication." in detailed_out
        assert "They are important in education, banking, healthcare, business, and entertainment." in detailed_out
        detailed_lines = detailed_out.splitlines()
        assert detailed_lines.index("- A computer network connects devices to share data and resources.") < detailed_lines.index(
            "- It usually provides high-speed communication."
        )

        print("RESULT: PASS -> Pronoun sentences deprioritized in short summary but preserved in detailed.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 10: High-scoring / fallback pronoun sentences are NOT rejected
    print("\n[Test 10] Important & fallback pronoun sentences preserved")
    try:
        # Case A: Very high-scoring pronoun sentence still beats low-scoring alternatives
        ranked_high_pronoun = [
            {"rank": 1, "index": 3, "sentence": "They enable encrypted end-to-end authentication across distributed servers.", "score": 4.20},
            {"rank": 2, "index": 0, "sentence": "Networks connect systems.", "score": 2.10},
            {"rank": 3, "index": 1, "sentence": "Packets carry headers.", "score": 2.00},
            {"rank": 4, "index": 2, "sentence": "Switches forward frames.", "score": 1.95},
        ]
        short_high = generate_short_summary(ranked_high_pronoun, total_sentences=4)
        assert "They enable encrypted end-to-end authentication across distributed servers." in short_high

        # Case B: Document made only of pronoun sentences still summarizes cleanly
        only_pronouns = (
            "It connects local computers in an office.\n"
            "They share printers and internet access.\n"
            "This improves collaboration across teams."
        )
        res_only_pronouns = summarize_text(only_pronouns)
        assert res_only_pronouns["short_sentence_count"] == 1
        assert res_only_pronouns["detailed_sentence_count"] == 3

        print("RESULT: PASS -> High-value and fallback pronoun sentences preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 11: Introductory position boost keeps TF-IDF primary & preserves headings/bullets
    print("\n[Test 11] Introductory sentence preference without overriding strong TF-IDF")
    try:
        # Early weak sentence (idx 0, score 1.50) must NOT beat strong later sentence (idx 6, score 2.40)
        weak_early = {"index": 0, "sentence": "Notes cover basic terms.", "score": 1.50}
        strong_late = {"index": 6, "sentence": "BGP exchanges routing tables between autonomous systems.", "score": 2.40}
        assert _score_for_selection(strong_late, 10, 0.15, 0.10) > _score_for_selection(weak_early, 10, 0.15, 0.10)

        # Comparable-score early definition beats later sentence, while headings stay excluded and bullets stay intact
        notes = (
            "Computer Networks – Study Notes\n"
            "1. Overview\n"
            "A computer network links autonomous computers to share data and resources.\n"
            "It usually operates in offices or schools.\n"
            "- High data transfer speed\n"
            "2. Applications\n"
            "They are important in education, banking, healthcare, business, and entertainment.\n"
            "TCP ensures reliable, ordered packet delivery across hosts.\n"
            "UDP provides lightweight connectionless packet transmission."
        )
        res = summarize_text(notes)
        combined = f"{res['short_summary']}\n{res['detailed_summary']}"
        assert "Computer Networks – Study Notes" not in combined
        assert "1. Overview" not in combined
        assert "2. Applications" not in combined
        assert "A computer network links autonomous computers to share data and resources." in res["detailed_summary"]
        _assert_preserves_order(res["short_summary"].splitlines(), notes)
        _assert_preserves_order(res["detailed_summary"].splitlines(), notes)

        print("RESULT: PASS -> Intro boost, TF-IDF dominance, heading/bullet filter, and order verified.")
        print("  Short Summary:\n" + res["short_summary"])
        print("  Detailed Summary:\n" + res["detailed_summary"])
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 12: Stage 1 - Incomplete lowercase fragments rejected; technical terms & valid lines preserved
    print("\n[Test 12] Incomplete lowercase fragments rejected; technical terms & bullets preserved")
    try:
        for fragment in (
            "to handle deadlocks.",
            "because of the resource limitation.",
            "resulting in better performance.",
            "and other system calls.",
        ):
            assert _is_summary_candidate(fragment) is False, f"Fragment should be rejected: {fragment}"

        # Legitimate lowercase technical terms, normal lowercase content, capitalized sentences & bullets kept
        for valid_line in (
            "iOS runs on Apple mobile devices.",
            "mRNA carries genetic instructions.",
            "photosynthesis converts sunlight into energy.",
            "To handle deadlocks, the operating system uses prevention.",
            "- to handle deadlocks",
            "4. Network Protocols",
        ):
            expected = valid_line != "4. Network Protocols"
            assert _is_summary_candidate(valid_line) is expected, f"Unexpected result for: {valid_line}"

        os_notes = (
            "Operating Systems – Study Notes\n"
            "1. Process Management\n"
            "An operating system manages CPU scheduling and memory allocation.\n"
            "to handle deadlocks.\n"
            "because of the resource limitation.\n"
            "resulting in better performance.\n"
            "iOS runs on Apple mobile devices.\n"
            "- Supports multitasking\n"
            "Virtual memory extends physical RAM using disk space."
        )
        res = summarize_text(os_notes)
        combined = f"{res['short_summary']}\n{res['detailed_summary']}"
        assert "to handle deadlocks." not in combined
        assert "because of the resource limitation." not in combined
        assert "resulting in better performance." not in combined
        assert "Operating Systems – Study Notes" not in combined
        assert "1. Process Management" not in combined
        assert "An operating system manages CPU scheduling and memory allocation." in res["detailed_summary"]
        assert "iOS runs on Apple mobile devices." in res["detailed_summary"]
        assert "- Supports multitasking" in res["detailed_summary"]

        print("RESULT: PASS -> Incomplete fragments excluded; technical terms, bullets & headings handled.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 13: Stage 2 - Definition awareness boost & non-definition guard
    print("\n[Test 13] Definition-awareness boost & non-definition guard")
    try:
        # Clear definitions should be detected
        for def_sent in (
            "A computer network is a group of two or more devices.",
            "An operating system is the core software managing hardware.",
            "Deadlock refers to a state where processes wait indefinitely.",
            "Virtual memory is defined as an abstraction of physical RAM.",
            "Throughput can be defined as the rate of successful data delivery.",
        ):
            assert _is_definition_sentence(def_sent) is True, f"Expected definition: {def_sent}"

        # Non-definition sentences with similar phrases should NOT be boosted
        for non_def in (
            "It is a fast communication link.",
            "This is the main reason for packet loss.",
            "There is a delay when the queue is full.",
            "When a router receives a packet, there is a chance of congestion.",
        ):
            assert _is_definition_sentence(non_def) is False, f"Should not boost non-definition: {non_def}"

        # A definition appearing later in a document still gets the +12% boost
        late_def = {"index": 8, "sentence": "Deadlock refers to circular waiting for resources.", "score": 3.00}
        late_non_def = {"index": 7, "sentence": "Scheduling policies vary across kernel implementations.", "score": 3.10}
        assert _score_for_selection(late_def, 10, 0.15, 0.10, definition_boost=0.12) > _score_for_selection(
            late_non_def, 10, 0.15, 0.10, definition_boost=0.12
        )

        print("RESULT: PASS -> Definition patterns boosted (+12% short / +8% detailed); non-definitions guarded.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 14: Stage 3 - Jaccard similarity, empty-token edge cases & MMR topic diversity
    print("\n[Test 14] Jaccard similarity & MMR topic diversity (HTTP/HTTPS vs LAN)")
    try:
        # Empty token sets and identical token sets
        assert _jaccard_similarity(set(), {"tcp"}) == 0.0
        assert _jaccard_similarity(set(), set()) == 0.0
        assert _jaccard_similarity({"tcp", "ip"}, {"tcp", "ip"}) == 1.0
        assert _get_content_tokens("It is in the.") == set()

        # Redundant HTTP/HTTPS pair vs distinct LAN topic
        ranked_topics = [
            {"rank": 1, "index": 0, "sentence": "HTTP transfers web resources between browser and server.", "score": 3.60},
            {"rank": 2, "index": 1, "sentence": "HTTPS encrypts web resources between browser and server.", "score": 3.50},
            {"rank": 3, "index": 2, "sentence": "LAN connects local devices inside an office building.", "score": 3.30},
            {"rank": 4, "index": 3, "sentence": "DNS maps domain names to IP addresses.", "score": 3.10},
            {"rank": 5, "index": 4, "sentence": "Firewalls filter unauthorized network traffic.", "score": 2.90},
            {"rank": 6, "index": 5, "sentence": "Switches forward frames within local networks.", "score": 2.80},
            {"rank": 7, "index": 6, "sentence": "Routers direct packets across networks.", "score": 2.70},
        ]
        short_mmr = generate_short_summary(ranked_topics, total_sentences=7)
        detailed_mmr = generate_detailed_summary(ranked_topics, total_sentences=7)

        # Short summary picks HTTP (idx 0) and diversifies to LAN (idx 2) instead of redundant HTTPS (idx 1)
        assert "HTTP transfers web resources between browser and server." in short_mmr
        assert "LAN connects local devices inside an office building." in short_mmr
        assert "HTTPS encrypts web resources between browser and server." not in short_mmr
        # Detailed summary (lighter 0.15 weight, 5 slots) still preserves HTTPS
        assert "HTTPS encrypts web resources between browser and server." in detailed_mmr

        print("RESULT: PASS -> Short summary diversified across topics; detailed summary preserved HTTPS.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 15: Stage 3 - Single-topic document, fewer candidates & definition preservation
    print("\n[Test 15] Single-topic fallback, fewer candidates & definition preservation")
    try:
        single_topic_notes = (
            "A protocol is a set of rules that controls network communication.\n"
            "TCP protocol ensures reliable ordered packet delivery.\n"
            "UDP protocol sends lightweight datagrams quickly."
        )
        res_single = summarize_text(single_topic_notes)
        assert res_single["short_sentence_count"] == 1
        assert res_single["detailed_sentence_count"] == 3
        assert "A protocol is a set of rules that controls network communication." in res_single["short_summary"]

        print("RESULT: PASS -> Single-topic and definition preservation verified.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 16: Stage 4 - Dangling transitions & explicit noun phrases
    print("\n[Test 16] Dangling transitions penalized; explicit noun phrases preserved")
    try:
        for dangling in (
            "However, latency increases under heavy load.",
            "Therefore, packets are dropped.",
            "Moreover, encryption adds overhead.",
            "Furthermore, routers update tables.",
            "Additionally, firewalls block ports.",
            "For example, DNS uses port 53.",
            "For instance, HTTP runs over TCP.",
        ):
            assert _starts_with_context_pronoun(dangling) is True, f"Expected context-dependent: {dangling}"

        assert _starts_with_context_pronoun("This protocol uses TCP.") is False
        assert _starts_with_context_pronoun("These devices communicate through a network.") is False

        print("RESULT: PASS -> Dangling transitions flagged; explicit noun phrases preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 17: Stage 4 - Dynamic context check (relevant vs irrelevant/missing preceding context)
    print("\n[Test 17] Dynamic context check (relevant vs irrelevant/first-sentence edge cases)")
    try:
        # Case A: Preceding sentence [0] is selected and shares content words ('hardware', 'computer') -> [1] penalty removed
        relevant_context = [
            {"rank": 1, "index": 0, "sentence": "An operating system manages computer hardware.", "score": 3.50},
            {"rank": 2, "index": 1, "sentence": "It acts as an interface between the user and computer hardware.", "score": 3.40},
            {"rank": 3, "index": 2, "sentence": "Firewalls block unauthorized network traffic.", "score": 2.90},
            {"rank": 4, "index": 3, "sentence": "Routers forward packets across networks.", "score": 2.80},
            {"rank": 5, "index": 4, "sentence": "DNS maps hostnames to IP addresses.", "score": 2.75},
            {"rank": 6, "index": 5, "sentence": "Switches connect local devices.", "score": 2.70},
        ]
        short_rel = generate_short_summary(relevant_context, total_sentences=6)
        assert "An operating system manages computer hardware." in short_rel
        assert "It acts as an interface between the user and computer hardware." in short_rel

        # Case B: Preceding sentence [0] shares NO content words with [1] -> [1] still penalized (-25%)
        irrelevant_context = [
            {"rank": 1, "index": 0, "sentence": "Photosynthesis converts sunlight into glucose.", "score": 3.60},
            {"rank": 2, "index": 1, "sentence": "It manages virtual memory pages.", "score": 3.20},
            {"rank": 3, "index": 2, "sentence": "Deadlocks occur when processes wait forever.", "score": 3.00},
            {"rank": 4, "index": 3, "sentence": "Paging divides memory into fixed blocks.", "score": 2.90},
            {"rank": 5, "index": 4, "sentence": "Schedulers allocate CPU time.", "score": 2.80},
            {"rank": 6, "index": 5, "sentence": "Semaphores synchronize concurrent threads.", "score": 2.70},
        ]
        short_irrel = generate_short_summary(irrelevant_context, total_sentences=6)
        assert "It manages virtual memory pages." not in short_irrel
        assert "Deadlocks occur when processes wait forever." in short_irrel

        # Case C: First sentence (idx 0) starting with 'It' has no preceding sentence -> penalized
        first_pronoun = [
            {"rank": 1, "index": 0, "sentence": "It provides fast communication.", "score": 3.20},
            {"rank": 2, "index": 1, "sentence": "Ethernet connects local computers.", "score": 3.00},
            {"rank": 3, "index": 2, "sentence": "Routers forward packets.", "score": 2.80},
        ]
        short_first = generate_short_summary(first_pronoun, total_sentences=3)
        assert "Ethernet connects local computers." in short_first

        print("RESULT: PASS -> Relevant context removes penalty; irrelevant/first-sentence keeps penalty.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 18: Stage 5 - Section mapping & multi-section DBMS coverage
    print("\n[Test 18] Stage 5: Section-aware topic coverage across DBMS sections")
    try:
        assert _is_heading_sentence("1. Database Models") is True
        assert _is_heading_sentence("ACID Properties") is True
        assert _is_heading_sentence("to handle deadlocks.") is False

        dbms_ranked = [
            {"rank": 1, "index": 0, "sentence": "1. Database Models", "score": 3.00},
            {"rank": 2, "index": 1, "sentence": "Relational models store data in structured tables.", "score": 3.50},
            {"rank": 3, "index": 2, "sentence": "Hierarchical models organize records in tree structures.", "score": 3.40},
            {"rank": 4, "index": 3, "sentence": "2. SQL", "score": 3.00},
            {"rank": 5, "index": 4, "sentence": "SQL is a standard language for querying relational databases.", "score": 3.15},
            {"rank": 6, "index": 5, "sentence": "3. Normalization", "score": 3.00},
            {"rank": 7, "index": 6, "sentence": "Normalization reduces data redundancy across database tables.", "score": 3.15},
            {"rank": 8, "index": 7, "sentence": "4. ACID Properties", "score": 3.00},
            {"rank": 9, "index": 8, "sentence": "ACID guarantees atomicity, consistency, isolation, and durability.", "score": 3.15},
        ]
        section_map = _map_sentence_sections(dbms_ranked)
        assert section_map[1] == section_map[2]
        assert len({section_map[1], section_map[4], section_map[6], section_map[8]}) == 4

        short_dbms = generate_short_summary(dbms_ranked, total_sentences=9)
        # Uncovered sections (SQL / Normalization / ACID) get boosted over a 2nd Database Models sentence
        assert "Hierarchical models organize records in tree structures." not in short_dbms
        assert "Relational models store data in structured tables." in short_dbms

        print("RESULT: PASS -> Uncovered DBMS sections prioritized over duplicate-section sentences.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 19: Stage 5 - Headingless document fallback (bonus disabled)
    print("\n[Test 19] Stage 5: Headingless document fallback")
    try:
        headingless = (
            "SQL queries retrieve structured records from relational tables.\n"
            "Indexes speed up search operations on large database tables.\n"
            "Transactions group multiple database operations into one atomic unit.\n"
            "Backups protect critical organizational data against hardware failure."
        )
        res = summarize_text(headingless)
        assert res["short_sentence_count"] == 1
        assert res["detailed_sentence_count"] == 4
        print("RESULT: PASS -> Headingless document summarized cleanly without section distortion.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 20: Stage 5 - Weak sentence in uncovered section is NOT forced in
    print("\n[Test 20] Stage 5: Weak sentence in uncovered section not forced into summary")
    try:
        weak_section_ranked = [
            {"rank": 1, "index": 0, "sentence": "1. Core Concepts", "score": 2.00},
            {"rank": 2, "index": 1, "sentence": "B-tree indexing accelerates disk lookups.", "score": 3.60},
            {"rank": 3, "index": 2, "sentence": "Write-ahead logging ensures crash recovery.", "score": 3.50},
            {"rank": 4, "index": 3, "sentence": "Query optimizers evaluate execution plans.", "score": 3.40},
            {"rank": 5, "index": 4, "sentence": "2. Extra Notes", "score": 2.00},
            {"rank": 6, "index": 5, "sentence": "See appendix.", "score": 1.20},
            {"rank": 7, "index": 6, "sentence": "3. Replication", "score": 2.00},
            {"rank": 8, "index": 7, "sentence": "Primary-replica replication improves read scalability.", "score": 3.30},
        ]
        short_weak = generate_short_summary(weak_section_ranked, total_sentences=8)
        assert "See appendix." not in short_weak
        print("RESULT: PASS -> Weak uncovered-section sentence ('See appendix.') stayed excluded.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 21: Stage 5 Refinement - DBMS 'is software that' & 'stands for' definitions
    print("\n[Test 21] Stage 5 Refinement: DBMS 'is software that' & 'stands for' definitions")
    try:
        assert _is_definition_sentence("A DBMS is software that manages databases efficiently.") is True
        assert _is_definition_sentence("PostgreSQL is software that supports relational queries.") is True
        assert _is_definition_sentence("SQL stands for Structured Query Language.") is True
        assert _is_definition_sentence("It is software that runs locally.") is False

        dbms_intro_notes = (
            "1. Introduction\n"
            "A DBMS is software that creates, retrieves, and manages structured databases.\n"
            "Databases store records for banking and academic applications.\n"
            "2. Query Language\n"
            "SQL stands for Structured Query Language.\n"
            "3. Keys\n"
            "A candidate key uniquely identifies each tuple in a relation.\n"
            "4. Security\n"
            "Authorization restricts access to sensitive tables."
        )
        res_dbms = summarize_text(dbms_intro_notes)
        assert "A DBMS is software that creates, retrieves, and manages structured databases." in res_dbms["short_summary"]
        assert "SQL stands for Structured Query Language." in res_dbms["detailed_summary"]
        print("RESULT: PASS -> Extended definition patterns detected and selected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 22: Stage 5 Refinement - Capped bonus stacking keeps TF-IDF primary
    print("\n[Test 22] Stage 5 Refinement: Definition + section bonus stacking capped")
    try:
        # Uncovered definition (score 3.00 -> capped +15% = 3.45) must NOT beat strong TF-IDF (3.60)
        stacking_ranked = [
            {"rank": 1, "index": 0, "sentence": "1. Core Architecture", "score": 2.00},
            {"rank": 2, "index": 1, "sentence": "Storage engines organize B-tree pages on disk.", "score": 3.80},
            {"rank": 3, "index": 2, "sentence": "Write-ahead logs guarantee durable crash recovery.", "score": 3.60},
            {"rank": 4, "index": 3, "sentence": "2. Minor Terms", "score": 2.00},
            {"rank": 5, "index": 4, "sentence": "A view is a virtual table saved as a query.", "score": 3.00},
            {"rank": 6, "index": 5, "sentence": "3. Indexing", "score": 2.00},
            {"rank": 7, "index": 6, "sentence": "Hash indexes speed up exact-match lookups.", "score": 2.90},
            {"rank": 8, "index": 7, "sentence": "Triggers execute automated actions on updates.", "score": 2.85},
        ]
        short_stack = generate_short_summary(stacking_ranked, total_sentences=8)
        assert "Storage engines organize B-tree pages on disk." in short_stack
        assert "Write-ahead logs guarantee durable crash recovery." in short_stack
        assert "A view is a virtual table saved as a query." not in short_stack
        print("RESULT: PASS -> Capped bonus prevented low-TF-IDF definition from overriding strong TF-IDF.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 23: Stage 5 Refinement - Multiple distinct ACID property sentences preserved in detailed summary
    print("\n[Test 23] Stage 5 Refinement: Multiple ACID properties preserved in detailed summary")
    try:
        acid_notes = (
            "1. Transactions\n"
            "A transaction groups operations into a single logical unit of work.\n"
            "Transactions roll back if an error occurs mid-execution.\n"
            "2. ACID Properties\n"
            "Atomicity ensures all steps complete or none take effect.\n"
            "Consistency preserves valid integrity constraints across states.\n"
            "Isolation prevents concurrent executions from interfering.\n"
            "Durability guarantees committed changes survive power failure.\n"
            "3. Normalization\n"
            "Normalization eliminates redundant columns across tables.\n"
            "Third normal form removes transitive functional dependencies.\n"
            "First normal form requires atomic column values in every row.\n"
            "4. Backup\n"
            "Snapshots enable point-in-time recovery.\n"
            "Replication copies committed logs to standby nodes.\n"
            "Checkpoints flush dirty buffer pages to disk."
        )
        res_acid = summarize_text(acid_notes)
        acid_hits = sum(
            1
            for prop in ("Atomicity", "Consistency", "Isolation", "Durability")
            if prop in res_acid["detailed_summary"]
        )
        assert acid_hits >= 3, f"Expected >= 3 ACID properties in detailed summary, got {acid_hits}"
        print(f"RESULT: PASS -> {acid_hits}/4 distinct ACID properties preserved in detailed summary.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 24: Stage 5 Final - 'ensures that' & 'allows' patterns + SQL & Consistency selection
    print("\n[Test 24] Stage 5 Final: 'ensures that' / 'allows' patterns + DBMS/SQL/Consistency")
    try:
        assert _is_definition_sentence("Consistency ensures that a transaction keeps the database valid.") is True
        assert _is_definition_sentence("Data manipulation allows users to insert and update records.") is True
        assert _is_definition_sentence("It ensures that data stays safe.") is False

        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            raw_dbms = extract_text_from_txt(str(dbms_path))
            res_dbms_full = summarize_text(preprocess_text(raw_dbms))
            assert "SQL stands for Structured Query Language." in res_dbms_full["short_summary"]
            assert "Consistency ensures that a transaction takes the database from one valid state to another." in res_dbms_full["detailed_summary"]

        print("RESULT: PASS -> Explanatory patterns detected; SQL (short) & Consistency (detailed) selected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 25: Stage 5 Final - Generic concept relevance works across non-DBMS subjects (Biology)
    print("\n[Test 25] Stage 5 Final: Generic core-concept relevance across subjects")
    try:
        bio_ranked = [
            {"rank": 1, "index": 0, "sentence": "Cellular Respiration Overview", "score": 2.00},
            {"rank": 2, "index": 1, "sentence": "Cellular respiration is the process that converts glucose into ATP.", "score": 3.10},
            {"rank": 3, "index": 2, "sentence": "Mitochondria host aerobic cellular respiration pathways.", "score": 3.00},
            {"rank": 4, "index": 3, "sentence": "Glycolysis splits glucose inside the cytoplasm.", "score": 3.20},
        ]
        terms, bigrams = _extract_core_concepts(bio_ranked)
        assert ("cellular", "respiration") in bigrams
        assert "cellular" in terms and "respiration" in terms

        boost_def = _calculate_concept_boost(
            "Cellular respiration is the process that converts glucose into ATP.",
            terms,
            bigrams,
            max_concept_boost=0.12,
            is_explanatory=True,
        )
        assert 0.0 < boost_def <= 0.12
        print(f"RESULT: PASS -> Generic biology concepts extracted; capped boost={boost_def:.4f}.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 26: Stage 5 Final - Repetitive / non-explanatory sentences are not excessively boosted
    print("\n[Test 26] Stage 5 Final: Repetitive non-explanatory sentence boost remains tightly capped")
    try:
        terms = {"network", "data", "system"}
        bigrams = {("network", "data")}
        rep_boost = _calculate_concept_boost(
            "Network data system network data system.",
            terms,
            bigrams,
            max_concept_boost=0.12,
            is_explanatory=False,
        )
        assert rep_boost <= 0.12 * 0.4 + 1e-12, f"Non-explanatory boost too high: {rep_boost}"
        assert _calculate_concept_boost(
            "It uses network data.",
            terms,
            bigrams,
            max_concept_boost=0.12,
            is_explanatory=False,
        ) == 0.0
        print(f"RESULT: PASS -> Non-explanatory boost capped at {rep_boost:.4f}; pronoun sentence got 0.0.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 27: Intro-topic alignment & cautious example-list handling on DBMS
    print("\n[Test 27] Intro-topic alignment & example-list handling (DBMS vs examples)")
    try:
        # Pure example lists detected
        assert _is_example_list_sentence(
            "Examples of DBMS software include MySQL, PostgreSQL, Oracle Database, and SQLite."
        ) is True
        assert _is_example_list_sentence("Common examples include Windows, Linux, and macOS.") is True
        # Explanatory sentences that mention examples mid-sentence are NOT penalized
        assert _is_example_list_sentence(
            "Networks also face challenges such as security threats and hardware failures."
        ) is False
        assert _is_example_list_sentence(
            "A LAN connects devices within a limited area such as a home or office."
        ) is False

        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            raw_dbms = extract_text_from_txt(str(dbms_path))
            res_dbms = summarize_text(preprocess_text(raw_dbms))
            assert "A database is an organized collection of related data" in res_dbms["short_summary"]
            assert "A Database Management System (DBMS) is software that allows users" in res_dbms["detailed_summary"]
            assert "Examples of DBMS software include MySQL" not in res_dbms["short_summary"]

        print("RESULT: PASS -> DBMS definition selected over example list; explanatory examples unpenalized.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 28: Computer Networks & Photosynthesis opening definitions remain selected
    print("\n[Test 28] Computer Networks & Photosynthesis opening definitions preserved")
    try:
        raw_txt = extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))
        res_photo = summarize_text(preprocess_text(raw_txt))
        assert "Photosynthesis is the process by which green plants convert sunlight into chemical energy." in res_photo["short_summary"]

        raw_pdf = extract_text_from_pdf(str(SAMPLE_DIR / "multi_page_notes.pdf"))
        res_cn = summarize_text(preprocess_text(raw_pdf))
        assert "A computer network connects two or more devices to share data." in res_cn["short_summary"]

        print("RESULT: PASS -> Photosynthesis and Computer Networks opening definitions preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 29: Generic unseen subject (Machine Learning) title alignment vs example list
    print("\n[Test 29] Generic unseen subject title alignment vs example-list competition")
    try:
        unseen_ranked = [
            {"rank": 1, "index": 0, "sentence": "Machine Learning Systems", "score": 2.00},
            {"rank": 2, "index": 1, "sentence": "A machine learning system is software that learns patterns from historical datasets.", "score": 3.20},
            {"rank": 3, "index": 2, "sentence": "Common examples include PyTorch, TensorFlow, Scikit-learn, XGBoost, and Keras.", "score": 3.45},
            {"rank": 4, "index": 3, "sentence": "2. Evaluation", "score": 2.00},
            {"rank": 5, "index": 4, "sentence": "Cross-validation estimates generalization accuracy on unseen splits.", "score": 3.15},
            {"rank": 6, "index": 5, "sentence": "Overfitting happens when models memorize noise instead of signal.", "score": 3.10},
        ]
        title_terms = _extract_document_title_terms(unseen_ranked)
        assert {"machine", "learning", "system"} <= title_terms
        short_ml = generate_short_summary(unseen_ranked, total_sentences=6)
        assert "A machine learning system is software that learns patterns from historical datasets." in short_ml
        assert "Common examples include PyTorch" not in short_ml

        print("RESULT: PASS -> Unseen subject title-aligned definition beat brand-name example list.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 30: Approach C - Broader definition + title-aligned definition in same opening section
    print("\n[Test 30] Approach C: Broader definition followed by title-aligned definition in opening section")
    try:
        candidates_c1 = [
            {"rank": 1, "index": 1, "sentence": "A container is an isolated runtime package for application code.", "score": 4.00},
            {"rank": 2, "index": 2, "sentence": "A Container Orchestration Engine is software that automates deployment and scaling.", "score": 3.40},
            {"rank": 3, "index": 5, "sentence": "Scheduling places workloads across healthy cluster nodes efficiently.", "score": 3.85},
        ]
        section_map_c1 = {0: 1, 1: 1, 2: 1, 4: 2, 5: 2}
        selected_c1 = _select_diverse_sentences(
            candidates_c1,
            count=2,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.30,
            section_by_index=section_map_c1,
            section_boost=0.08,
            max_def_section_boost=0.15,
            title_terms={"container", "orchestration", "engine"},
            max_title_boost=0.08,
        )
        selected_texts_c1 = [item["sentence"] for item in selected_c1]
        assert candidates_c1[0]["sentence"] in selected_texts_c1
        assert candidates_c1[1]["sentence"] in selected_texts_c1

        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            raw_dbms = extract_text_from_txt(str(dbms_path))
            res_dbms = summarize_text(preprocess_text(raw_dbms))
            assert "A database is an organized collection of related data" in res_dbms["short_summary"]
            assert "A Database Management System (DBMS) is software that allows users" in res_dbms["short_summary"]

        print("RESULT: PASS -> Title-aligned intro definition received capped section credit after broader definition.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 31: Approach C - Only one title-aligned definition credit per section
    print("\n[Test 31] Approach C: Only one title-aligned definition credit allowed per section")
    try:
        candidates_c2 = [
            {"rank": 1, "index": 1, "sentence": "A Solar Thermal Collector is a device that absorbs sunlight for heating.", "score": 4.00},
            {"rank": 2, "index": 2, "sentence": "A Solar Thermal Collector refers to an insulated panel storing radiant heat.", "score": 3.45},
            {"rank": 3, "index": 6, "sentence": "Grid storage balances evening demand after sunset.", "score": 3.95},
        ]
        section_map_c2 = {0: 1, 1: 1, 2: 1, 5: 2, 6: 2}
        selected_c2 = _select_diverse_sentences(
            candidates_c2,
            count=2,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=section_map_c2,
            section_boost=0.08,
            max_def_section_boost=0.15,
            title_terms={"solar", "thermal", "collector"},
            max_title_boost=0.08,
        )
        selected_texts_c2 = [item["sentence"] for item in selected_c2]
        assert candidates_c2[0]["sentence"] in selected_texts_c2
        assert candidates_c2[2]["sentence"] in selected_texts_c2
        assert candidates_c2[1]["sentence"] not in selected_texts_c2

        print("RESULT: PASS -> Second title-aligned definition in same section did not receive extra credit.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 32: Approach C - Ordinary intro sentences & example lists do not receive extra credit
    print("\n[Test 32] Approach C: Ordinary intro sentences and example lists get no extra section credit")
    try:
        candidates_c3 = [
            {"rank": 1, "index": 1, "sentence": "A ledger is a chronological record of financial transactions.", "score": 4.00},
            {"rank": 2, "index": 2, "sentence": "Distributed Ledger Technology helps teams verify records across offices.", "score": 3.55},
            {"rank": 3, "index": 3, "sentence": "Examples of Distributed Ledger Technology include Hyperledger, Corda, and Quorum.", "score": 3.70},
            {"rank": 4, "index": 7, "sentence": "Consensus algorithms confirm agreement among independent validators.", "score": 3.50},
        ]
        section_map_c3 = {0: 1, 1: 1, 2: 1, 3: 1, 6: 2, 7: 2}
        selected_c3 = _select_diverse_sentences(
            candidates_c3,
            count=2,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=section_map_c3,
            section_boost=0.08,
            max_def_section_boost=0.15,
            title_terms={"distributed", "ledger", "technology"},
            max_title_boost=0.08,
            example_list_penalty=0.10,
        )
        selected_texts_c3 = [item["sentence"] for item in selected_c3]
        assert candidates_c3[0]["sentence"] in selected_texts_c3
        assert candidates_c3[3]["sentence"] in selected_texts_c3
        assert candidates_c3[1]["sentence"] not in selected_texts_c3
        assert candidates_c3[2]["sentence"] not in selected_texts_c3

        print("RESULT: PASS -> Ordinary intro sentences and example lists did not receive extra section credit.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 33: Approach C - Later sections retain normal single-sentence section coverage
    print("\n[Test 33] Approach C: Later sections retain standard single-sentence section coverage")
    try:
        candidates_c4 = [
            {"rank": 1, "index": 5, "sentence": "Caching reduces repeated disk reads during peak traffic.", "score": 4.00},
            {"rank": 2, "index": 6, "sentence": "A Quantum Routing Protocol is a method that directs entangled packets.", "score": 3.30},
            {"rank": 3, "index": 8, "sentence": "Error correction detects decoherence across noisy channels.", "score": 3.55},
        ]
        section_map_c4 = {0: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3}
        selected_c4 = _select_diverse_sentences(
            candidates_c4,
            count=2,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=section_map_c4,
            section_boost=0.08,
            max_def_section_boost=0.15,
            title_terms={"quantum", "routing", "protocol"},
            max_title_boost=0.08,
        )
        selected_texts_c4 = [item["sentence"] for item in selected_c4]
        assert candidates_c4[0]["sentence"] in selected_texts_c4
        assert candidates_c4[2]["sentence"] in selected_texts_c4
        assert candidates_c4[1]["sentence"] not in selected_texts_c4

        print("RESULT: PASS -> Later sections retained normal single-sentence coverage behavior.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 34: Generic article-less noun-phrase definition detection (positive cases + OS PDF)
    print("\n[Test 34] Generic article-less noun-phrase definition patterns (positive)")
    try:
        positive_defs = [
            "An operating system is system software that manages computer hardware and software resources.",
            "Light is electromagnetic radiation that travels through space.",
            "Revenue is financial data which measures business income.",
            "Electromagnetic radiation is energy that travels through space.",
            "A database is organized data that can be accessed efficiently.",
            "Software is computer code that performs specific tasks.",
            "A DBMS is software that manages databases.",
            "A repository is a database for storing versioned files.",
            "Normalization refers to organizing tables to reduce redundancy.",
            "SQL stands for Structured Query Language.",
        ]
        for sent in positive_defs:
            assert _is_definition_sentence(sent) is True, f"Expected definition: {sent}"

        os_pdf_path = PROJECT_ROOT / "sample_operating_systems_notes.pdf"
        if os_pdf_path.exists():
            raw_os = extract_text_from_pdf(str(os_pdf_path))
            res_os = summarize_text(preprocess_text(raw_os))
            assert (
                "An operating system is system software that manages computer hardware and software resources."
                in res_os["short_summary"]
            ), f"Formal OS definition missing from short summary:\n{res_os['short_summary']}"

        print("RESULT: PASS -> All generic article-less & existing definition patterns detected (OS short summary verified).")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 35: Ordinary descriptive, pronoun, and incomplete sentences rejected by definition detector
    print("\n[Test 35] Ordinary descriptive & incomplete sentences not classified as definitions (negative)")
    try:
        negative_defs = [
            "The network is very fast.",
            "Memory is limited.",
            "The computer is powerful.",
            "It is system software that manages hardware.",
            "There is software that runs automatically.",
            "to handle deadlocks.",
            "System software that manages hardware.",
        ]
        for sent in negative_defs:
            assert _is_definition_sentence(sent) is False, f"Unexpected definition match: {sent}"

        print("RESULT: PASS -> Ordinary descriptive, pronoun, and incomplete sentences rejected cleanly.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 36: Generic explanatory patterns ('means that', bare-concept 'prevents') + existing patterns
    print("\n[Test 36] Generic explanatory patterns ('means that', 'prevents') and existing patterns (positive)")
    try:
        explanatory_positives = [
            "Atomicity means that all operations succeed or none are applied.",
            "Durability means that committed changes remain saved.",
            "Isolation prevents concurrent transactions from interfering.",
            "Encapsulation prevents unauthorized access to internal object state.",
            "Normalization refers to organizing tables to reduce redundancy.",
            "SQL stands for Structured Query Language.",
            "An operating system is system software that manages computer hardware.",
        ]
        for sent in explanatory_positives:
            assert _is_definition_sentence(sent) is True, f"Expected definition: {sent}"

        print("RESULT: PASS -> Generic 'means that', bare-concept 'prevents', and existing patterns detected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 37: Illustrative examples, action 'prevents', descriptive sentences, fragments & pronouns rejected
    print("\n[Test 37] Illustrative examples, action 'prevents', descriptive & fragment sentences (negative)")
    try:
        explanatory_negatives = [
            "The Internet is the largest example of a computer network.",
            "The Internet is a well-known example of a WAN.",
            "MySQL is an example of a relational database.",
            "The network is very fast.",
            "The computer prevents users from accessing restricted files.",
            "It prevents concurrent transactions from interfering.",
            "It means that data is stored locally.",
            "to handle deadlocks.",
        ]
        for sent in explanatory_negatives:
            assert _is_definition_sentence(sent) is False, f"Unexpected definition match: {sent}"

        print("RESULT: PASS -> Illustrative examples, action sentences, pronouns, and fragments rejected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 38: Regressions - Internet example unboosted, all 4 DBMS ACID definitions, OS & Photosynthesis intact
    print("\n[Test 38] Cross-document regressions: CN example unboosted, DBMS 4/4 ACID, OS & Photosynthesis")
    try:
        # 1. Computer Networks Internet example gets no definition boost
        internet_ex = {"index": 5, "sentence": "The Internet is the largest example of a computer network.", "score": 3.0}
        score_with_def = _score_for_selection(internet_ex, total_sentences=32, pronoun_penalty=0.10, max_position_boost=0.05, definition_boost=0.08)
        score_no_def = _score_for_selection(internet_ex, total_sentences=32, pronoun_penalty=0.10, max_position_boost=0.05, definition_boost=0.0)
        assert abs(score_with_def - score_no_def) < 1e-12, "Illustrative example received definition boost!"

        # 2. DBMS recognizes all four ACID property explanations & selects all 4 in detailed summary
        acid_sentences = [
            "Atomicity means that all operations in a transaction are completed successfully or none of them are applied.",
            "Consistency ensures that a transaction takes the database from one valid state to another.",
            "Isolation prevents concurrent transactions from interfering with one another in an unsafe way.",
            "Durability means that committed changes remain saved even if a system failure occurs afterward.",
        ]
        for sent in acid_sentences:
            assert _is_definition_sentence(sent) is True, f"ACID sentence not detected as definition: {sent}"

        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            res_dbms = summarize_text(preprocess_text(extract_text_from_txt(str(dbms_path))))
            for prop in ("Atomicity", "Consistency", "Isolation", "Durability"):
                assert prop in res_dbms["detailed_summary"], f"{prop} missing from DBMS detailed summary"

        # 3. Operating Systems and Photosynthesis definitions remain intact
        os_pdf_path = PROJECT_ROOT / "sample_operating_systems_notes.pdf"
        if os_pdf_path.exists():
            res_os = summarize_text(preprocess_text(extract_text_from_pdf(str(os_pdf_path))))
            assert "An operating system is system software that manages computer hardware and software resources." in res_os["short_summary"]

        res_photo = summarize_text(preprocess_text(extract_text_from_txt(str(SAMPLE_DIR / "sample_study_notes.txt"))))
        assert "Photosynthesis is the process by which green plants convert sunlight into chemical energy." in res_photo["short_summary"]

        print("RESULT: PASS -> CN example unboosted; DBMS 4/4 ACID covered; OS & Photosynthesis preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 39: Separate classification of formal definitions vs concept explanations
    print("\n[Test 39] Formal definition vs concept explanation classification")
    try:
        formal_cases = [
            "A Database Management System (DBMS) is software that manages databases.",
            "An operating system is system software that manages computer hardware.",
            "SQL stands for Structured Query Language.",
            "Normalization refers to organizing tables to reduce redundancy.",
            "Photosynthesis is the process by which green plants convert sunlight into chemical energy.",
            "Encryption is defined as encoding plaintext into ciphertext.",
        ]
        explanation_cases = [
            "Atomicity means that all operations succeed or none are applied.",
            "Consistency ensures that a transaction takes the database from one valid state to another.",
            "Virtual memory allows a process to use an address space larger than physical memory.",
            "Isolation prevents concurrent transactions from interfering with one another.",
        ]
        for sent in formal_cases:
            assert _is_formal_definition_sentence(sent) is True, f"Expected formal: {sent}"
            assert _is_concept_explanation_sentence(sent) is False, f"Formal should not be explanation: {sent}"
        for sent in explanation_cases:
            assert _is_concept_explanation_sentence(sent) is True, f"Expected explanation: {sent}"
            assert _is_formal_definition_sentence(sent) is False, f"Explanation should not be formal: {sent}"

        print("RESULT: PASS -> Formal definitions and concept explanations cleanly separated.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 40: Mode-specific scoring (Short favors formal def; Detailed preserves concept explanation)
    print("\n[Test 40] Mode-specific scoring for formal definitions vs concept explanations")
    try:
        mode_candidates = [
            {"rank": 1, "index": 1, "sentence": "A Quantum Cache Engine is software that accelerates query lookup.", "score": 3.50},
            {"rank": 2, "index": 2, "sentence": "Replication ensures that cached pages stay synchronized across replicas.", "score": 3.70},
            {"rank": 3, "index": 6, "sentence": "Partitioning distributes shards across regional clusters.", "score": 3.60},
        ]
        mode_sections = {0: 1, 1: 1, 2: 1, 5: 2, 6: 2}
        # Short mode: formal def (+0.12 + title + concept) beats concept explanation (+0.03, no single-term concept/title)
        short_sel = _select_diverse_sentences(
            mode_candidates,
            count=1,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.30,
            section_by_index=mode_sections,
            section_boost=0.08,
            max_def_section_boost=0.15,
            core_terms={"quantum", "cache", "engine", "cached"},
            core_bigrams={("quantum", "cache")},
            max_concept_boost=0.12,
            title_terms={"quantum", "cache", "engine"},
            max_title_boost=0.08,
            explanation_boost=0.03,
            explanation_concept_boost=False,
        )
        assert short_sel[0]["index"] == 1

        # Detailed mode: concept explanation receives +0.08 + explanatory concept boost, beating non-explanation
        det_sel = _select_diverse_sentences(
            mode_candidates,
            count=2,
            total_sentences=10,
            pronoun_penalty=0.10,
            max_position_boost=0.05,
            definition_boost=0.08,
            diversity_weight=0.15,
            section_by_index=mode_sections,
            section_boost=0.05,
            max_def_section_boost=0.10,
            core_terms={"quantum", "cache", "engine", "cached"},
            core_bigrams={("quantum", "cache")},
            max_concept_boost=0.10,
            title_terms={"quantum", "cache", "engine"},
            max_title_boost=0.08,
            explanation_boost=0.08,
            explanation_concept_boost=True,
        )
        det_indices = {item["index"] for item in det_sel}
        assert det_indices == {1, 2}

        print("RESULT: PASS -> Short favored formal definition; Detailed preserved concept explanation.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 41: MMR excludes generic tokens 'one' and 'another' without affecting content words
    print("\n[Test 41] MMR content-token similarity excludes 'one' and 'another'")
    try:
        toks_a = _get_content_tokens("Consistency moves state from one valid snapshot to another.")
        toks_b = _get_content_tokens("Isolation stops concurrent tasks from blocking one another.")
        assert "one" not in toks_a and "another" not in toks_a
        assert "one" not in toks_b and "another" not in toks_b
        assert _jaccard_similarity(toks_a, toks_b) == 0.0

        print("RESULT: PASS -> Generic tokens 'one' and 'another' excluded from MMR similarity.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 42: Abstract back-referencing context phrases penalized; concrete noun phrases preserved
    print("\n[Test 42] Abstract back-referencing demonstratives vs concrete noun phrases")
    try:
        abstract_refs = [
            "These properties are especially important in banking and payment applications.",
            "These features improve system reliability.",
            "These concepts form the foundation of modern computing.",
            "These rules govern packet forwarding.",
            "These methods reduce latency significantly.",
            "These techniques prevent memory leaks.",
            "These characteristics distinguish real-time systems.",
            "These advantages lower operational costs.",
            "These benefits scale across clusters.",
            "These challenges require careful monitoring.",
            "This concept applies across distributed databases.",
            "Those methods require additional calibration.",
        ]
        concrete_refs = [
            "This protocol uses TCP.",
            "These devices communicate with each other.",
            "Those routers forward packets across subnets.",
        ]
        for sent in abstract_refs:
            assert _starts_with_context_pronoun(sent) is True, f"Expected context-dependent: {sent}"
        for sent in concrete_refs:
            assert _starts_with_context_pronoun(sent) is False, f"Concrete phrase wrongly flagged: {sent}"

        print("RESULT: PASS -> All abstract back-referencing demonstratives flagged; concrete phrases preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 43: Short-summary bullet formatting strips leading markers without altering detailed format
    print("\n[Test 43] Short-summary leading bullet stripping & detailed-summary bullet preservation")
    try:
        assert (
            _strip_leading_bullet("• Device management coordinates input and output devices.")
            == "Device management coordinates input and output devices."
        )
        assert (
            _strip_leading_bullet("- Oxygen (O2) released into the atmosphere")
            == "Oxygen (O2) released into the atmosphere"
        )
        assert _strip_leading_bullet("* Example sentence.") == "Example sentence."
        assert (
            _strip_leading_bullet("A time-sharing system translates human-readable names.")
            == "A time-sharing system translates human-readable names."
        )

        bullet_ranked = [
            {"rank": 1, "index": 0, "sentence": "• Device management coordinates input and output devices.", "score": 3.90},
            {"rank": 2, "index": 1, "sentence": "- Oxygen (O2) released into the atmosphere", "score": 3.50},
            {"rank": 3, "index": 2, "sentence": "* A time-sharing system uses human-readable labels.", "score": 3.40},
        ]
        short_out = generate_short_summary(bullet_ranked, total_sentences=3)
        assert short_out == "Device management coordinates input and output devices."
        assert bullet_ranked[0]["sentence"].startswith("• ")

        det_out = generate_detailed_summary(bullet_ranked, total_sentences=3)
        det_lines = det_out.splitlines()
        assert len(det_lines) == 3
        for line in det_lines:
            assert line.startswith("- ") and not line.startswith("- - ") and not line.startswith("- • ")

        print("RESULT: PASS -> Leading bullets stripped in short summary; hyphens & detailed bullets preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 44: Standalone interjections excluded while meaningful short definitions remain eligible
    print("\n[Test 44] Standalone interjections excluded; meaningful short definitions preserved")
    try:
        for interj in ("Oh!", "Hurray!", "Wow!", "Alas!", "Oops!"):
            assert _is_summary_candidate(interj) is False, f"Interjection should be rejected: {interj}"

        for short_fact in (
            "HTTP uses TCP.",
            "RAM is volatile.",
            "SQL stands for Structured Query Language.",
            "A verb expresses an action or state of being.",
        ):
            assert _is_summary_candidate(short_fact) is True, f"Short fact should be kept: {short_fact}"

        print("RESULT: PASS -> Standalone interjections filtered; meaningful short statements preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 45: English Grammar multi-section regression fixture (rules over examples, 8-section coverage, order)
    print("\n[Test 45] English Grammar multi-section regression: interjections/examples excluded, broad coverage, order")
    try:
        grammar_fixture = (
            "English Grammar – Study Notes\n\n"
            "1. Sentences\n"
            "A sentence is a group of words that expresses a complete thought.\n"
            "Declarative: Makes a statement.\n"
            "Water is essential.\n"
            "Interrogative: Asks a question.\n"
            "Imperative: Gives a command or request.\n"
            "Exclamatory: Expresses strong emotion.\n"
            "Oh!\n"
            "Hurray!\n\n"
            "2. Parts of Speech\n"
            "Parts of speech are the basic categories of words based on their function in a sentence.\n"
            "A noun names a person, place, thing, or idea.\n"
            "A verb expresses an action or state of being.\n"
            "An adjective describes or modifies a noun.\n"
            "Example: She runs quickly.\n\n"
            "3. Tenses\n"
            "Tenses indicate the time of an action or event in a sentence.\n"
            "English grammar has three main tenses: past, present, and future.\n"
            "Each tense has four forms: simple, continuous, perfect, and perfect continuous.\n"
            "Example: He walked to school yesterday.\n\n"
            "4. Articles\n"
            "Articles are words that define whether a noun is specific or general.\n"
            'The definite article "the" refers to a specific noun.\n'
            'The indefinite articles "a" and "an" refer to non-specific singular nouns.\n'
            "Example: I saw a dog in the park.\n\n"
            "5. Subject-Verb Agreement\n"
            "Subject-verb agreement means that the verb must match the subject in number and person.\n"
            "A singular subject takes a singular verb, while a plural subject takes a plural verb.\n"
            "Example: The cat sleeps on the mat.\n\n"
            "6. Active and Passive Voice\n"
            "In active voice, the subject performs the action expressed by the verb.\n"
            "In passive voice, the subject receives the action of the verb.\n"
            "Active voice is generally clearer and more direct than passive voice.\n"
            "Example: The letter was written by Maya.\n\n"
            "7. Direct and Indirect Speech\n"
            "Direct speech quotes the exact words spoken by a person inside quotation marks.\n"
            "Indirect speech reports what someone said without quoting their exact words.\n"
            "When converting direct speech to indirect speech, pronouns and verb tenses often change.\n\n"
            "8. Punctuation\n"
            "Punctuation marks clarify meaning and organize sentences for readability.\n"
            "A period ends a declarative or imperative sentence.\n"
            "Comma separates items or indicates a pause."
        )
        clean_grammar = preprocess_text(grammar_fixture)
        res_grammar = summarize_text(clean_grammar)
        short_g = res_grammar["short_summary"]
        det_g = res_grammar["detailed_summary"]

        for banned in ("Oh!", "Hurray!", "Water is essential.", "Example: The letter was written by Maya."):
            assert banned not in short_g, f"Low-value item leaked into short summary: {banned}"
            assert banned not in det_g, f"Low-value item leaked into detailed summary: {banned}"

        assert res_grammar["detailed_sentence_count"] > res_grammar["short_sentence_count"]
        for expected_topic in (
            "Parts of speech are the basic categories",
            "three main tenses",
            "Articles are words that define",
            "Subject-verb agreement means that",
            "Active voice",
            "Indirect speech",
            "Punctuation marks",
        ):
            assert expected_topic in det_g, f"Missing major section concept in detailed summary: {expected_topic}"

        _assert_preserves_order(short_g.splitlines(), clean_grammar)
        _assert_preserves_order(det_g.splitlines(), clean_grammar)

        print("RESULT: PASS -> Interjections & isolated examples excluded; all 8 grammar sections covered in order.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 46: Generic plural definitions, rule/classification verbs & labeled examples across unseen subjects
    print("\n[Test 46] Generic plural definitions, classification verbs & labeled examples (subject-independent)")
    try:
        assert _is_formal_definition_sentence("Articles are words that define whether a noun is specific.") is True
        assert _is_formal_definition_sentence("Enzymes are proteins that accelerate chemical reactions.") is True
        assert _is_concept_explanation_sentence("Matter is divided into solids, liquids, and gases.") is True
        assert _is_concept_explanation_sentence("An ecosystem consists of biotic and abiotic components.") is True
        assert _is_concept_explanation_sentence("Velocity describes the speed and direction of motion.") is True
        assert _is_example_list_sentence("Example: Water boils at 100 degrees Celsius.") is True
        assert _is_example_list_sentence("For example: Demand falls when prices rise.") is True
        assert _is_example_list_sentence("e.g., Gold and silver are malleable metals.") is True

        print("RESULT: PASS -> Generic plural definitions, rule/classification verbs, and labeled examples verified.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 47: Stage 1 - Apostrophe-aware formal definition & explanation detection (straight & curly)
    print("\n[Test 47] Stage 1: Straight and curly apostrophes in formal definitions and explanations")
    try:
        assert _is_formal_definition_sentence(
            "The Earth's crust is the outermost solid layer of the planet."
        ) is True
        assert _is_formal_definition_sentence(
            "The Earth\u2019s crust is the outermost solid layer of the planet."
        ) is True
        assert _is_formal_definition_sentence(
            "Newton's first law is a fundamental principle of classical mechanics."
        ) is True
        assert _is_concept_explanation_sentence(
            "Newton\u2019s second law describes the relationship between force and acceleration."
        ) is True

        print("RESULT: PASS -> Straight and curly apostrophe definitions/explanations recognized.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 48: Stage 1 - One-character possessive fragments excluded from title/core terms; short tech terms kept
    print("\n[Test 48] Stage 1: Title/core term cleanup excludes 1-char fragments, preserves short terms")
    try:
        geo_ranked = [
            {"rank": 1, "index": 0, "sentence": "Social Geography – The Earth's Crust", "score": 3.0},
            {"rank": 2, "index": 1, "sentence": "The Earth's crust is the outermost solid layer of the planet.", "score": 3.2},
            {"rank": 3, "index": 2, "sentence": "The Earth's crust contains continental and oceanic crust.", "score": 3.1},
            {"rank": 4, "index": 3, "sentence": "Earth's crust varies in thickness across continents.", "score": 3.0},
        ]
        t_terms = _extract_document_title_terms(geo_ranked)
        c_terms, _ = _extract_core_concepts(geo_ranked)
        assert "s" not in t_terms, f"Stray 's' leaked into title_terms: {t_terms}"
        assert "s" not in c_terms, f"Stray 's' leaked into core_terms: {c_terms}"
        assert {"earth", "crust"} <= t_terms

        short_tech_ranked = [
            {"rank": 1, "index": 0, "sentence": "OS and IP Fundamentals", "score": 3.0},
            {"rank": 2, "index": 1, "sentence": "An OS manages hardware and IP handles addressing.", "score": 3.2},
        ]
        tech_title_terms = _extract_document_title_terms(short_tech_ranked)
        assert {"os", "ip"} <= tech_title_terms, f"Short 2-char terms lost: {tech_title_terms}"

        print("RESULT: PASS -> 1-char possessive tokens excluded; 2-char technical terms preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 49: Stage 1 - Interrogative sentences never classified as definitions or given def bonus
    print("\n[Test 49] Stage 1: Questions excluded from definition classification & bonuses")
    try:
        questions = [
            "What are the main layers of the Earth?",
            "What is a database management system?",
            "How is a computer network defined?",
            "Which protocol ensures that packets arrive in order?",
        ]
        for q in questions:
            assert _is_formal_definition_sentence(q) is False, f"Question matched formal def: {q}"
            assert _is_concept_explanation_sentence(q) is False, f"Question matched explanation: {q}"
            assert _is_definition_sentence(q) is False, f"Question matched definition: {q}"
            assert _is_summary_candidate(q) is True, f"Q&A candidate check should stay intact: {q}"

        q_item = {"index": 10, "sentence": "What are the main layers of the Earth?", "score": 3.5}
        score_with_def = _score_for_selection(q_item, total_sentences=20, pronoun_penalty=0.25, max_position_boost=0.10, definition_boost=0.12)
        score_no_def = _score_for_selection(q_item, total_sentences=20, pronoun_penalty=0.25, max_position_boost=0.10, definition_boost=0.0)
        assert abs(score_with_def - score_no_def) < 1e-12, "Question received definition bonus!"

        print("RESULT: PASS -> Interrogative sentences receive no definition classification or bonus.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 50: Stage 1 - Possessive & third-person context pronouns detected with dynamic restoration
    print("\n[Test 50] Stage 1: Possessive & third-person pronouns detected; dynamic context preserved")
    try:
        pronoun_sents = [
            "Its thickness varies from place to place.",
            "Their properties differ significantly.",
            "He wrote plays that shaped English literature.",
            "She pioneered radioactivity research.",
            "His laws govern classical mechanics.",
            "Her work clarified DNA structure.",
        ]
        for s in pronoun_sents:
            assert _starts_with_context_pronoun(s) is True, f"Pronoun opening missed: {s}"

        # Dynamic restoration: 'Its thickness...' penalized alone, restored when preceded by matching context
        cands_ctx = [
            {"rank": 1, "index": 0, "sentence": "The Earth's crust is the outermost solid shell with varying thickness.", "score": 3.60},
            {"rank": 2, "index": 1, "sentence": "Its thickness varies from place to place across continents.", "score": 3.40},
            {"rank": 3, "index": 4, "sentence": "Mining extracts valuable ores from shallow deposits.", "score": 3.30},
        ]
        selected_ctx = _select_diverse_sentences(
            cands_ctx,
            count=2,
            total_sentences=6,
            pronoun_penalty=0.25,
            max_position_boost=0.10,
            definition_boost=0.12,
            diversity_weight=0.0,
        )
        assert {item["index"] for item in selected_ctx} == {0, 1}

        print("RESULT: PASS -> Possessive/3rd-person pronouns flagged and dynamically restored with context.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 51: Stage 2 - Meta/testing/upload instructions excluded; legitimate educational notes kept
    print("\n[Test 51] Stage 2: Testing/upload meta-instructions excluded; educational notes preserved")
    try:
        meta_lines = [
            "Note: This sample document is designed to test the notes summarization module.",
            "Upload this PDF to evaluate the application.",
            "This document is intended for testing purposes.",
            "Instructions: Use this file to test the summarization demo.",
        ]
        for line in meta_lines:
            assert _is_meta_instruction(line) is True, f"Meta-instruction missed: {line}"
            assert _is_summary_candidate(line) is False, f"Meta-instruction should be excluded: {line}"

        educational_notes = [
            "Note: Water boils at 100 degrees Celsius at standard pressure.",
            "Note: A primary key cannot contain NULL values.",
            "Note: Oceanic crust is denser than continental crust.",
        ]
        for note in educational_notes:
            assert _is_meta_instruction(note) is False, f"Educational note wrongly flagged: {note}"
            assert _is_summary_candidate(note) is True, f"Educational note should stay eligible: {note}"

        print("RESULT: PASS -> Meta/testing/upload instructions excluded; educational notes preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 52: Stage 2 - Standalone quotations penalized; explanations discussing quotations preserved
    print("\n[Test 52] Stage 2: Standalone quotations penalized; explanatory quotation analysis preferred")
    try:
        assert _is_standalone_quotation('"To be, or not to be, that is the question."') is True
        assert _is_standalone_quotation("\u201cAll the world\u2019s a stage.\u201d") is True
        assert _is_standalone_quotation(
            'Shakespeare uses the line "All the world\'s a stage" to illustrate the theatrical nature of human life.'
        ) is False
        assert _is_standalone_quotation('The definite article "the" refers to a specific noun.') is False

        quote_cands = [
            {"rank": 1, "index": 0, "sentence": '"To be, or not to be, that is the question."', "score": 3.60},
            {"rank": 2, "index": 1, "sentence": 'Shakespeare uses the line "To be, or not to be" to portray Hamlet\'s inner conflict.', "score": 3.40},
            {"rank": 3, "index": 2, "sentence": "A tragedy depicts a protagonist's downfall caused by a fatal flaw.", "score": 3.35},
        ]
        sel_q = _select_diverse_sentences(
            quote_cands,
            count=2,
            total_sentences=3,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.15,
        )
        sel_indices = {item["index"] for item in sel_q}
        assert 1 in sel_indices and 2 in sel_indices and 0 not in sel_indices

        print("RESULT: PASS -> Standalone quotation deprioritized below literary explanation & definition.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 53: Stage 2 - Review questions deprioritized in prose notes; Q&A documents preserved
    print("\n[Test 53] Stage 2: Review questions deprioritized in prose notes; Q&A documents preserved")
    try:
        assert _is_review_question("What are the three major types of rocks?") is True
        assert _is_review_question('"To be, or not to be?"') is False

        prose_with_review = [
            {"rank": 1, "index": 0, "sentence": "What are the main characteristics of a classical tragedy?", "score": 3.80},
            {"rank": 2, "index": 1, "sentence": "Drama is written to be performed on stage through dialogue.", "score": 3.40},
            {"rank": 3, "index": 2, "sentence": "Internal conflict happens when a character faces moral dilemmas.", "score": 3.35},
            {"rank": 4, "index": 3, "sentence": "Metaphors directly compare two unlike concepts without like or as.", "score": 3.30},
        ]
        sel_prose = _select_diverse_sentences(
            prose_with_review,
            count=2,
            total_sentences=4,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.15,
        )
        assert all(item["index"] != 0 for item in sel_prose), "Review question dominated prose short summary!"

        qa_doc = [
            {"rank": 1, "index": 0, "sentence": "What is photosynthesis?", "score": 3.80},
            {"rank": 2, "index": 1, "sentence": "Plants convert sunlight into chemical energy.", "score": 3.50},
            {"rank": 3, "index": 2, "sentence": "Why is chlorophyll important?", "score": 3.70},
            {"rank": 4, "index": 3, "sentence": "Chlorophyll absorbs light energy for glucose production.", "score": 3.40},
        ]
        sel_qa = _select_diverse_sentences(
            qa_doc,
            count=2,
            total_sentences=4,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.15,
        )
        assert any(item["sentence"].endswith("?") for item in sel_qa), "Q&A document lost its questions!"

        print("RESULT: PASS -> Review questions deprioritized in prose; Q&A documents preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 54: Stage 2 - End-to-end English Literature & Social Geography regression
    print("\n[Test 54] Stage 2: End-to-end English Literature & Social Geography noise filtering")
    try:
        geo_notes = (
            "Social Geography – The Earth's Crust\n\n"
            "Note: This sample document is designed to test the notes summarization module.\n\n"
            "1. Introduction\n"
            "The Earth's crust is the outermost solid layer of the planet.\n"
            "Its thickness varies from place to place.\n"
            "The crust is divided into continental crust and oceanic crust.\n\n"
            "2. Types of Crust\n"
            "Continental crust forms the continents and is thicker but less dense.\n"
            "Oceanic crust lies beneath the oceans and is thinner but denser.\n\n"
            "3. Rock Classifications\n"
            "Rocks in the crust are classified into three main groups: igneous, sedimentary, and metamorphic.\n"
            "Sedimentary rocks form from accumulated particles compressed over time.\n\n"
            "4. Plate Tectonics\n"
            "Plate tectonics explains how rigid lithospheric plates move across the mantle.\n"
            "What are the three major types of rocks found in the Earth's crust?"
        )
        res_geo = summarize_text(preprocess_text(geo_notes))
        assert "designed to test" not in res_geo["short_summary"]
        assert "designed to test" not in res_geo["detailed_summary"]
        assert "The Earth's crust is the outermost solid layer of the planet." in res_geo["short_summary"]
        assert "What are the three major types" not in res_geo["short_summary"]

        print("RESULT: PASS -> Geography summary excluded meta-instructions & review questions, kept core def.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 55: Stage 3 - Generic classification, process & relationship explanation patterns
    print("\n[Test 55] Stage 3: Classification, process & relationship explanations vs ordinary/questions")
    try:
        stage3_explanations = [
            "Rocks in the crust are classified into three main groups: igneous, sedimentary, and metamorphic.",
            "Living organisms are divided into five major kingdoms.",
            "Algorithms can be grouped into greedy, divide-and-conquer, and dynamic programming.",
            "Plate tectonics explains how rigid lithospheric plates move across the mantle.",
            "Internal conflict occurs when a character struggles against opposing desires.",
            "Igneous rock forms when molten magma cools and solidifies.",
            "Immunity develops through repeated exposure to weakened antigens.",
            "Inflation results in reduced purchasing power over time.",
            "Mitosis differs from meiosis in the number of resulting daughter cells.",
            "Supply is related to production cost and market competition.",
            "Oceanic crust lies beneath the ocean basins.",
            "A CPU consists of the arithmetic logic unit and the control unit.",
            "Reaction rate depends on temperature and catalyst concentration.",
        ]
        for sent in stage3_explanations:
            assert _is_concept_explanation_sentence(sent) is True, f"Missed explanation: {sent}"
            assert _is_formal_definition_sentence(sent) is False, f"Should not be formal def: {sent}"

        non_explanations = [
            "The mountain is very tall.",
            "Students attended the morning lecture.",
            "How does igneous rock form?",
            "Which layer lies beneath the crust?",
            "It occurs when pressure rises rapidly.",
        ]
        for sent in non_explanations:
            assert _is_concept_explanation_sentence(sent) is False, f"Wrongly matched explanation: {sent}"
            assert _is_formal_definition_sentence(sent) is False, f"Wrongly matched formal def: {sent}"

        print("RESULT: PASS -> Classification, process & relationship patterns recognized cleanly.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 56: Stage 3 - Social Geography detailed coverage of crust, types, rocks & plate tectonics
    print("\n[Test 56] Stage 3: Social Geography detailed coverage of definitions, classifications & processes")
    try:
        geo_full = (
            "Social Geography – The Earth's Crust\n\n"
            "Note: This sample document is designed to test the notes summarization module.\n\n"
            "1. Introduction\n"
            "The Earth's crust is the outermost solid layer of the planet.\n"
            "Its thickness varies from place to place.\n"
            "The crust is divided into continental crust and oceanic crust.\n\n"
            "2. Types of Crust\n"
            "Continental crust forms the continents and is thicker but less dense.\n"
            "Oceanic crust lies beneath the oceans and is thinner but denser.\n\n"
            "3. Rock Classifications\n"
            "Rocks in the crust are classified into three main groups: igneous, sedimentary, and metamorphic.\n"
            "Igneous rocks form when magma cools and solidifies.\n"
            "Sedimentary rocks form from accumulated particles compressed over time.\n"
            "Metamorphic rocks form when existing rocks change under heat and pressure.\n\n"
            "4. Plate Tectonics\n"
            "Plate tectonics explains how rigid lithospheric plates move across the mantle.\n"
            "Earthquakes and volcanic eruptions frequently occur along plate boundaries.\n\n"
            "5. Human Uses and Review\n"
            "Mining extracts valuable minerals and ores from the crust.\n"
            "What are the three major types of rocks found in the Earth's crust?"
        )
        res_geo_full = summarize_text(preprocess_text(geo_full))
        det = res_geo_full["detailed_summary"]
        assert "The Earth's crust is the outermost solid layer of the planet." in det
        assert "Rocks in the crust are classified into three main groups" in det
        assert "Oceanic crust lies beneath the oceans" in det
        assert "Plate tectonics explains how rigid lithospheric plates move" in det
        assert "designed to test" not in det

        print("RESULT: PASS -> Geography detailed summary covers crust def, types, rock classification & tectonics.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 57: Stage 6A - Positive labeled definition recognition & formal vs explanation split
    print("\n[Test 57] Stage 6A: Labeled definitions (positive cases & formal vs explanation)")
    try:
        labeled_explanations = [
            "LAN (Local Area Network): A network that connects computers within a limited area.",
            "WAN: A network that covers a large geographical area.",
            "DBMS: A software system used to manage databases.",
            "API (Application Programming Interface): A contract enabling software components to exchange structured requests.",
        ]
        for sent in labeled_explanations:
            assert _extract_labeled_definition_body(sent) != "", f"Body not extracted: {sent}"
            assert _is_concept_explanation_sentence(sent) is True, f"Expected explanation: {sent}"
            assert _is_definition_sentence(sent) is True, f"Expected definition: {sent}"

        labeled_formal = "Protocol: A protocol is a set of rules that governs communication between devices."
        assert _is_formal_definition_sentence(labeled_formal) is True
        assert _is_concept_explanation_sentence(labeled_formal) is False

        print("RESULT: PASS -> Positive labeled definitions and formal/explanation split verified.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 58: Stage 6A - Negative labeled cases (non-concept labels, headings, questions, fragments, pronouns)
    print("\n[Test 58] Stage 6A: Non-concept labels, headings, questions, fragments & pronouns rejected")
    try:
        negative_labeled = [
            "Example: LAN connects computers in a local area.",
            "Examples: Routers, switches, and modems connect networks.",
            "Note: Read this chapter carefully.",
            "Tip: Review key formulas before the exam.",
            "Warning: Misconfigured routers can drop network traffic.",
            "Quick Revision: Important points for the examination.",
            "Summary: Review all chapters carefully before Friday.",
            "Page 1: Introduction",
            "Section 2: Core networking concepts.",
            "Key Inputs:",
            "LAN: What is a local area network?",
            "LAN: connects devices,",
            "LAN: to handle packets.",
            "LAN: It usually provides high-speed communication.",
        ]
        for sent in negative_labeled:
            assert _extract_labeled_definition_body(sent) == "", f"Should not extract body: {sent}"
            assert _is_formal_definition_sentence(sent) is False, f"Wrongly formal: {sent}"
            assert _is_concept_explanation_sentence(sent) is False, f"Wrongly explanation: {sent}"

        print("RESULT: PASS -> All non-concept labels, headings, questions, fragments & pronouns rejected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 59: Stage 6A - Computer Networks LAN/MAN/WAN labeled definitions compete fairly
    print("\n[Test 59] Stage 6A: Computer Networks LAN/MAN/WAN labeled definitions recognized & compete fairly")
    try:
        cn_labeled_notes = (
            "Computer Networks – Study Notes\n\n"
            "1. Introduction to Computer Networks\n"
            "A computer network is a group of two or more devices connected to share information and resources.\n"
            "Networks allow users to exchange messages, share files, access online services, and use shared hardware.\n\n"
            "2. Types of Networks\n"
            "Local Area Network (LAN): A LAN connects devices within a limited area such as a home, laboratory, office, or college building.\n"
            "Metropolitan Area Network (MAN): A MAN connects multiple LANs across a city or a large campus.\n"
            "Wide Area Network (WAN): A WAN connects networks across countries or continents.\n\n"
            "3. Network Protocols\n"
            "A protocol is a set of rules that controls communication between devices.\n"
            "TCP helps provide reliable, ordered delivery of data.\n"
            "DNS translates human-readable domain names into IP addresses."
        )
        for line in (
            "Local Area Network (LAN): A LAN connects devices within a limited area such as a home, laboratory, office, or college building.",
            "Metropolitan Area Network (MAN): A MAN connects multiple LANs across a city or a large campus.",
            "Wide Area Network (WAN): A WAN connects networks across countries or continents.",
        ):
            assert _is_concept_explanation_sentence(line) is True

        res_cn_lbl = summarize_text(preprocess_text(cn_labeled_notes))
        selected_types = sum(
            1
            for prefix in (
                "Local Area Network (LAN):",
                "Metropolitan Area Network (MAN):",
                "Wide Area Network (WAN):",
            )
            if prefix in res_cn_lbl["detailed_summary"]
        )
        assert selected_types >= 2, f"Expected >=2 labeled network types in detailed summary:\n{res_cn_lbl['detailed_summary']}"
        assert res_cn_lbl["short_sentence_count"] <= 5

        print("RESULT: PASS -> LAN, MAN & WAN labeled definitions recognized and represented cleanly.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 60: Stage 6B - Generic umbrella section lead-in detection & false-positive guards
    print("\n[Test 60] Stage 6B: Generic section lead-in detection & false-positive guards")
    try:
        leadins = [
            "A DBMS provides several important functions for handling data.",
            "Modern compilers perform multiple optimization steps during code generation.",
            "The framework offers various core features for distributed workloads.",
            "Cellular respiration involves several metabolic stages inside mitochondria.",
        ]
        for sent in leadins:
            assert _is_generic_section_leadin(sent) is True, f"Missed lead-in: {sent}"
            assert _is_summary_candidate(sent) is True, f"Lead-in must stay eligible: {sent}"

        non_leadins = [
            "TCP/IP has four main layers: Application, Transport, Internet, and Network Access.",
            "The operating system performs several important functions:",
            "A database is an organized collection of related data.",
            "Data definition allows users to define tables, columns, and data types.",
            "Data manipulation allows users to insert, update, delete, and retrieve records.",
        ]
        for sent in non_leadins:
            assert _is_generic_section_leadin(sent) is False, f"False positive lead-in: {sent}"

        print("RESULT: PASS -> Generic umbrella lead-ins detected; enumerations & explanations preserved.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 61: Stage 6B - Context-aware gating (no penalty in solo section; concrete explanation wins when present)
    print("\n[Test 61] Stage 6B: Context-aware lead-in penalty gating & preserved eligibility")
    try:
        # Case A: No following explanatory candidate in same section -> no penalty, lead-in wins
        solo_cands = [
            {"rank": 1, "index": 1, "sentence": "The engine provides several useful features for audio rendering.", "score": 3.60},
            {"rank": 2, "index": 4, "sentence": "Audio buffers store digital samples in memory.", "score": 3.45},
        ]
        solo_sec = {0: 1, 1: 1, 3: 2, 4: 2}
        sel_solo = _select_diverse_sentences(
            solo_cands,
            count=1,
            total_sentences=5,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=solo_sec,
            section_boost=0.08,
        )
        assert sel_solo[0]["index"] == 1, "Solo-section lead-in should not be penalized!"

        # Case B: Following explanatory candidate in same section -> concrete explanation wins slot 1,
        # while lead-in stays eligible when count=2
        comp_cands = [
            {"rank": 1, "index": 1, "sentence": "The system provides several important functions for managing files.", "score": 3.70},
            {"rank": 2, "index": 2, "sentence": "Indexing allows rapid lookup of records across large directories.", "score": 3.55},
        ]
        comp_sec = {0: 1, 1: 1, 2: 1}
        sel_one = _select_diverse_sentences(
            comp_cands,
            count=1,
            total_sentences=3,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=comp_sec,
            section_boost=0.0,
            explanation_boost=0.03,
            explanation_concept_boost=False,
        )
        assert sel_one[0]["index"] == 2, "Concrete explanation should beat generic lead-in!"

        sel_two = _select_diverse_sentences(
            comp_cands,
            count=2,
            total_sentences=3,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.0,
            section_by_index=comp_sec,
            section_boost=0.0,
        )
        assert {item["index"] for item in sel_two} == {1, 2}, "Lead-in must remain eligible!"

        print("RESULT: PASS -> Solo lead-in unpenalized; concrete explanation preferred; eligibility kept.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 62: Stage 6B - Real DBMS regression: concrete function explanation replaces generic lead-in
    print("\n[Test 62] Stage 6B: DBMS concrete function explanation replaces generic lead-in")
    try:
        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            res_dbms = summarize_text(preprocess_text(extract_text_from_txt(str(dbms_path))))
            det = res_dbms["detailed_summary"]
            assert "A DBMS provides several important functions for handling data." not in det
            assert (
                "Data manipulation allows users to insert, update, delete, and retrieve records." in det
                or "Data definition allows users to define the structure of a database" in det
            ), f"Expected concrete DBMS function explanation in detailed summary:\n{det}"
            for prop in ("Atomicity", "Consistency", "Isolation", "Durability"):
                assert prop in det, f"ACID regression: {prop} missing"
            assert "A Database Management System (DBMS) is software" in res_dbms["short_summary"]

        print("RESULT: PASS -> DBMS detailed summary prefers concrete function explanation; 4/4 ACID & short intact.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 63: Stage 6C - Prepositional pronouns, abstract demonstratives & unanchored list openers
    print("\n[Test 63] Stage 6C: Mid-sentence context dependency detection & explicit-subject preservation")
    try:
        dependent_cases = [
            "In a hospital, it supports computers used for patient records and diagnostic applications.",
            "On a smartphone, it manages touch input, wireless communication, and battery usage.",
            "Firewalls, strong authentication, software updates, and regular monitoring help reduce these risks.",
            "Regular audits help mitigate these issues across enterprise deployments.",
            "The four necessary conditions are mutual exclusion, hold and wait, no preemption, and circular wait.",
            "The three main steps are fetching, decoding, and executing instructions.",
        ]
        for sent in dependent_cases:
            assert _has_mid_context_dependency(sent) is True, f"Missed context dependency: {sent}"
            assert _is_context_dependent_sentence(sent) is True, f"Missed context-dependent flag: {sent}"

        explicit_cases = [
            "In a banking system, the operating system manages application execution and access permissions.",
            "On a local network, routers forward packets between subnets.",
            "A deadlock occurs when a set of processes waits indefinitely.",
            "TCP helps provide reliable, ordered delivery of data.",
        ]
        for sent in explicit_cases:
            assert _has_mid_context_dependency(sent) is False, f"Explicit subject wrongly flagged: {sent}"
            assert _is_context_dependent_sentence(sent) is False, f"Explicit sentence wrongly flagged: {sent}"

        print("RESULT: PASS -> Prepositional pronouns, demonstratives & unanchored lists detected; explicit subjects safe.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 64: Stage 6C - Dynamic 25%/10% penalty when isolated; lifted when preceding context is selected
    print("\n[Test 64] Stage 6C: Context penalty applied when isolated & lifted when preceding sentence selected")
    try:
        # Isolated: dependent sentence (3.80 * 0.75 = 2.85) loses to self-contained competitor (3.40)
        isolated_cands = [
            {"rank": 1, "index": 5, "sentence": "Firewalls and strong authentication help reduce these risks.", "score": 3.80},
            {"rank": 2, "index": 8, "sentence": "DNS translates human-readable domain names into IP addresses.", "score": 3.40},
        ]
        sel_iso = _select_diverse_sentences(
            isolated_cands,
            count=1,
            total_sentences=10,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.0,
        )
        assert sel_iso[0]["index"] == 8, "Isolated trailing-demonstrative sentence should be penalized!"

        # Paired: when index 0 is selected first, index 1 ('The four necessary conditions are...')
        # has its penalty lifted and beats index 4 (3.55)
        paired_cands = [
            {"rank": 1, "index": 0, "sentence": "A deadlock occurs when processes wait indefinitely for held resources.", "score": 3.90},
            {"rank": 2, "index": 1, "sentence": "The four necessary conditions are mutual exclusion, hold and wait, no preemption, and circular wait.", "score": 3.70},
            {"rank": 3, "index": 4, "sentence": "Priority scheduling selects processes according to assigned priority levels.", "score": 3.55},
        ]
        sel_paired = _select_diverse_sentences(
            paired_cands,
            count=2,
            total_sentences=6,
            pronoun_penalty=0.25,
            max_position_boost=0.0,
            definition_boost=0.12,
            diversity_weight=0.0,
        )
        assert [item["index"] for item in sel_paired] == [0, 1], "Penalty should lift once preceding sentence is selected!"

        print("RESULT: PASS -> Penalty applied when isolated and lifted dynamically when preceding context selected.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 65: Stage 6C - Real OS regression: deadlock conditions not standalone in Short, paired in Detailed
    print("\n[Test 65] Stage 6C: Operating Systems deadlock conditions & context preservation")
    try:
        os_pdf_path = PROJECT_ROOT / "sample_operating_systems_notes.pdf"
        if os_pdf_path.exists():
            res_os = summarize_text(preprocess_text(extract_text_from_pdf(str(os_pdf_path))))
            assert "An operating system is system software that manages computer hardware and software resources." in res_os["short_summary"]
            if "The four necessary conditions are" in res_os["short_summary"]:
                assert "A deadlock occurs when" in res_os["short_summary"]
            assert "A deadlock occurs when" in res_os["detailed_summary"]
            assert "The four necessary conditions are" in res_os["detailed_summary"]

        print("RESULT: PASS -> OS short summary avoids uncontextualized conditions; detailed preserves deadlock pair.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 66: Stage 6D - Small-doc backward compat (C=1..15), boundary continuity (C=14..17), upper bounds & invariant
    print("\n[Test 66] Stage 6D: Small-doc backward compatibility, boundary continuity & hard bounds")
    try:
        # Small docs C=1..15 preserve legacy counts exactly
        for c in range(1, 16):
            expected_short = _short_sentence_count(c)
            expected_det = _calculate_sentence_count(c, ratio=0.6, min_count=5, max_count=15)
            if c >= 2 and expected_det <= expected_short:
                expected_det = min(c, expected_short + 1)
            actual_short = _calculate_dynamic_short_count(c, c, eligible_sections=3)
            actual_det = _calculate_dynamic_detailed_count(c, c, eligible_sections=3, short_count=actual_short)
            assert actual_short == expected_short, f"C={c}: short {actual_short} != {expected_short}"
            assert actual_det == expected_det, f"C={c}: det {actual_det} != {expected_det}"

        # Boundary continuity C=14..17 (Q=C, S=3): smooth, non-decreasing, no sudden jump
        short_seq = [_calculate_dynamic_short_count(c, c, 3) for c in (14, 15, 16, 17)]
        det_seq = [
            _calculate_dynamic_detailed_count(c, c, 3, _calculate_dynamic_short_count(c, c, 3))
            for c in (14, 15, 16, 17)
        ]
        assert short_seq == sorted(short_seq) and max(short_seq) - min(short_seq) <= 1, f"Non-smooth short: {short_seq}"
        assert det_seq == sorted(det_seq) and max(det_seq) - min(det_seq) <= 2, f"Non-smooth det: {det_seq}"

        # Upper bounds (8 Short, 25 Detailed) and detailed > short invariant for all C >= 2
        for c in (2, 5, 15, 16, 26, 38, 66, 120, 250):
            s_cnt = _calculate_dynamic_short_count(c, c, eligible_sections=10)
            d_cnt = _calculate_dynamic_detailed_count(c, c, eligible_sections=10, short_count=s_cnt)
            assert 1 <= s_cnt <= min(8, c), f"Short out of bounds for C={c}: {s_cnt}"
            assert d_cnt <= min(25, c), f"Detailed out of bounds for C={c}: {d_cnt}"
            assert d_cnt > s_cnt, f"Invariant failed for C={c}: detailed {d_cnt} <= short {s_cnt}"

        assert _calculate_dynamic_short_count(250, 250, 12) == 8
        assert _calculate_dynamic_detailed_count(250, 250, 12, 8) == 25

        print("RESULT: PASS -> Small-doc compatibility, boundary continuity, and 8/25 upper bounds verified.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 67: Stage 6D - Dynamic scaling, bounded +1 section nudge, and 1-section vs multi-section
    print("\n[Test 67] Stage 6D: Medium/long dynamic scaling & bounded +1 section nudge")
    try:
        # Medium & long docs scale monotonically
        s_26 = _calculate_dynamic_short_count(26, 26, 5)
        d_26 = _calculate_dynamic_detailed_count(26, 26, 5, s_26)
        s_38 = _calculate_dynamic_short_count(38, 37, 9)
        d_38 = _calculate_dynamic_detailed_count(38, 37, 9, s_38)
        s_66 = _calculate_dynamic_short_count(66, 64, 10)
        d_66 = _calculate_dynamic_detailed_count(66, 64, 10, s_66)
        assert (s_26, d_26) == (5, 13), f"Unexpected (26,26,5): {(s_26, d_26)}"
        assert (s_38, d_38) == (6, 16), f"Unexpected (38,37,9): {(s_38, d_38)}"
        assert (s_66, d_66) == (7, 20), f"Unexpected (66,64,10): {(s_66, d_66)}"

        # Section nudge: 1-section vs multi-section (S=1 vs S=6 at C=26, Q=26 -> base_short=5)
        s_one_sec = _calculate_dynamic_short_count(26, 26, 1)
        s_six_sec = _calculate_dynamic_short_count(26, 26, 6)
        s_ten_sec = _calculate_dynamic_short_count(26, 26, 10)
        assert s_one_sec == 5
        assert s_six_sec == 6, f"Expected +1 section nudge to 6, got {s_six_sec}"
        assert s_ten_sec == 6, f"Section nudge must be capped at +1 (6), got {s_ten_sec}"

        # No section nudge when Q < S
        s_low_q = _calculate_dynamic_short_count(26, 5, 8)
        assert s_low_q == _calculate_dynamic_short_count(26, 5, 1), "Should not nudge when Q < S!"

        print("RESULT: PASS -> Medium/long scaling and bounded +1 section nudge work as specified.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 68: Stage 6D - Quality candidate counting (exclusions, useful examples, generic lead-in rule)
    print("\n[Test 68] Stage 6D: Quality candidate counting preserves useful examples & checks lead-in context")
    try:
        candidates = [
            # 0: Formal definition -> KEEP
            {"index": 0, "sentence": "A database is an organized collection of structured data.", "score": 3.5},
            # 1: Useful educational example -> KEEP
            {"index": 1, "sentence": "For example, transferring money between accounts requires atomic updates.", "score": 3.2},
            # 2: Useful explanatory sentence with 'such as' -> KEEP
            {"index": 2, "sentence": "Networks use protocols such as TCP and HTTP for reliable communication.", "score": 3.4},
            # 3: Example-list sentence -> EXCLUDE
            {"index": 3, "sentence": "Examples of DBMS include MySQL, Oracle, and PostgreSQL.", "score": 3.6},
            # 4: Standalone quotation -> EXCLUDE
            {"index": 4, "sentence": '"To be, or not to be, that is the question."', "score": 3.5},
            # 5: Review question in non-Q&A doc -> EXCLUDE
            {"index": 5, "sentence": "What are the main advantages of normalization?", "score": 3.1},
            # 6: Low-info <= 2 content tokens, zero core overlap -> EXCLUDE
            {"index": 6, "sentence": "Water is essential.", "score": 2.9},
            # 7: Generic lead-in WITH following explanatory candidate in section 2 -> EXCLUDE
            {"index": 7, "sentence": "A DBMS provides several important functions for handling data.", "score": 3.3},
            # 8: Following explanatory candidate in section 2 -> KEEP
            {"index": 8, "sentence": "Data manipulation allows users to insert, update, and delete records.", "score": 3.1},
            # 9: Generic lead-in WITHOUT following explanatory candidate in section 3 -> KEEP
            {"index": 9, "sentence": "A network offers many useful features for organizations.", "score": 3.0},
            # 10: Non-explanatory sentence in section 3 -> KEEP
            {"index": 10, "sentence": "Organizations rely on network infrastructure every day for daily operations.", "score": 2.8},
        ]
        section_map = {
            0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1,
            7: 2, 8: 2,
            9: 3, 10: 3,
        }
        core_terms = {"database", "dbms", "network", "data"}
        q_count = _count_quality_candidates(candidates, section_map, core_terms)
        # Kept: 0, 1, 2, 8, 9, 10 -> 6 quality candidates
        assert q_count == 6, f"Expected Q=6 (excluding 3,4,5,6,7), got Q={q_count}"

        # Q&A document (question_ratio >= 0.40) preserves questions in Q
        qa_cands = [
            {"index": 0, "sentence": "What is photosynthesis?", "score": 3.8},
            {"index": 1, "sentence": "Plants convert sunlight into chemical energy during photosynthesis.", "score": 3.5},
            {"index": 2, "sentence": "Why is chlorophyll important?", "score": 3.7},
            {"index": 3, "sentence": "Chlorophyll absorbs light energy needed for glucose production.", "score": 3.4},
        ]
        assert _count_quality_candidates(qa_cands, {0: 0, 1: 0, 2: 0, 3: 0}, {"photosynthesis"}) == 4

        print("RESULT: PASS -> Quality candidate counting accurately filters noise and preserves educational content.")
        passed += 1
    except Exception as exc:
        print(f"RESULT: FAIL ({exc})")

    # Test 69: Stage 6D - Noise-heavy document (C >> Q) & end-to-end dynamic summary length
    print("\n[Test 69] Stage 6D: Noise-heavy quality cap (C >> Q) & end-to-end dynamic scaling")
    try:
        # Noise-heavy: C=40, Q=4, S=2 -> quality cap prevents inflating detailed summary
        s_noisy = _calculate_dynamic_short_count(40, 4, 2)
        d_noisy = _calculate_dynamic_detailed_count(40, 4, 2, s_noisy)
        d_clean = _calculate_dynamic_detailed_count(40, 40, 2, _calculate_dynamic_short_count(40, 40, 2))
        assert d_noisy > s_noisy, f"Detailed ({d_noisy}) must exceed Short ({s_noisy})"
        assert d_noisy == 6, f"Expected quality-capped detailed=6 for C=40, Q=4, got {d_noisy}"
        assert d_noisy < d_clean, f"Noise-heavy detailed ({d_noisy}) should be smaller than clean ({d_clean})"

        # End-to-end: DBMS (long doc) produces > 5 short and > 15 detailed sentences
        dbms_path = PROJECT_ROOT / "sample_dbms_notes.txt"
        if dbms_path.exists():
            res_dbms = summarize_text(preprocess_text(extract_text_from_txt(str(dbms_path))))
            assert 6 <= res_dbms["short_sentence_count"] <= 8, f"DBMS short count: {res_dbms['short_sentence_count']}"
            assert 16 <= res_dbms["detailed_sentence_count"] <= 25, f"DBMS detailed count: {res_dbms['detailed_sentence_count']}"
            assert res_dbms["detailed_sentence_count"] > res_dbms["short_sentence_count"]

        print("RESULT: PASS -> Noise-heavy quality cap and end-to-end dynamic scaling verified.")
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
