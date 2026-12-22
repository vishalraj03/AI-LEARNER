def compute_scores_and_recommendations(
    word_count: int,
    duration_seconds: int,
    wpm: float,
    filler_count: int,
    pause_stats: dict,
    grammar_status: str,
    grammar_issues: list[dict],
    filler_breakdown: list[dict] | None = None,
    target_wpm: int = 145,
) -> dict:
    """
    Personalized Communication Improvement Engine.
    Evaluates speaking pace, filler words, pauses, and grammar from actual
    calculated metrics, producing measurable targets, rationale ('why_provided'),
    and practical coaching actions.
    """
    if word_count == 0 or duration_seconds == 0:
        return {
            "overall_score": 0.0,
            "clarity_score": 0.0,
            "pacing_score": 0.0,
            "conciseness_score": 0.0,
            "indicators": [
                {"metric": "Vocal Clarity", "score": 0, "benchmark": 80},
                {"metric": "Pacing Control", "score": 0, "benchmark": 80},
                {"metric": "Filler Restraint", "score": 0, "benchmark": 75},
                {"metric": "Pause Intention", "score": 0, "benchmark": 75},
                {"metric": "Grammar Accuracy", "score": 0, "benchmark": 85},
            ],
            "recommendations": [
                {
                    "area": "general",
                    "title": "No spoken words detected in audio",
                    "impact": "Notice",
                    "current_metric": f"0 words in {duration_seconds}s",
                    "target_metric": "At least 30 seconds of clear speech",
                    "why_provided": "Whisper transcription returned 0 words for this recording, so pace, filler, and grammar metrics cannot be evaluated.",
                    "action_step": "Verify your microphone input level in browser settings and record a 30–60 second sample.",
                    "detail": "Whisper did not detect spoken words. Check your microphone input and try again.",
                }
            ],
        }

    # 1. Pacing Control (optimal zone 130–160 WPM, centered around user's target_wpm)
    low_target = max(115, target_wpm - 15)
    high_target = min(170, target_wpm + 15)
    if low_target <= wpm <= high_target:
        pacing_score = 94.0
    elif wpm < low_target:
        pacing_score = max(40.0, 94.0 - (low_target - wpm) * 1.1)
    else:
        pacing_score = max(40.0, 94.0 - (wpm - high_target) * 1.1)

    # 2. Filler Restraint (fillers per 100 words)
    filler_rate = round((filler_count / max(word_count, 1)) * 100.0, 1)
    filler_restraint = max(35.0, min(100.0, 100.0 - filler_rate * 6.5))

    # 3. Pause Intention
    total_pauses = pause_stats.get("total_pauses", 0)
    strategic_pauses = pause_stats.get("strategic_pauses", 0)
    hesitant_pauses = pause_stats.get("hesitant_pauses", 0)
    avg_pause = pause_stats.get("avg_pause_seconds", 0.0)

    if total_pauses == 0:
        pause_score = 72.0 if duration_seconds < 20 else 60.0
    else:
        strategic_ratio = strategic_pauses / total_pauses
        pause_score = round(55.0 + strategic_ratio * 42.0, 1)

    # 4. Grammar Accuracy
    grammar_errors = [g for g in grammar_issues if g.get("severity") == "grammar"]
    style_notes = [g for g in grammar_issues if g.get("severity") == "style"]
    if grammar_status == "unavailable":
        grammar_score = 0.0
    else:
        grammar_score = max(45.0, min(100.0, 98.0 - len(grammar_errors) * 6.0))

    # 5. Vocal Clarity & Overall
    clarity_score = round(
        (pacing_score * 0.45 + filler_restraint * 0.35 + pause_score * 0.20), 1
    )
    conciseness_score = round(filler_restraint, 1)

    active_components = [pacing_score, filler_restraint, pause_score, clarity_score]
    if grammar_status == "available":
        active_components.append(grammar_score)
    overall_score = round(sum(active_components) / len(active_components), 1)

    indicators = [
        {"metric": "Vocal Clarity", "score": clarity_score, "benchmark": 80},
        {"metric": "Pacing Control", "score": round(pacing_score, 1), "benchmark": 80},
        {"metric": "Filler Restraint", "score": round(filler_restraint, 1), "benchmark": 75},
        {"metric": "Pause Intention", "score": round(pause_score, 1), "benchmark": 75},
        {"metric": "Grammar Accuracy", "score": round(grammar_score, 1), "benchmark": 85},
    ]

    recommendations: list[dict] = []

    # --- Recommendation A: Speaking Pace ---
    if wpm > high_target:
        recommendations.append(
            {
                "area": "pace",
                "title": f"Reduce speaking speed from {wpm} WPM into {low_target}–{high_target} WPM",
                "impact": "High Impact",
                "current_metric": f"{wpm} WPM ({word_count} words / {duration_seconds}s)",
                "target_metric": f"{low_target}–{high_target} WPM",
                "why_provided": f"Your measured speed of {wpm} WPM exceeded your upper target of {high_target} WPM, which can compress key points and reduce listener retention.",
                "action_step": "Insert a full breath after every period and slow down by ~15% when stating numbers or conclusions.",
                "detail": f"Aim to lower your pace by {round(wpm - target_wpm, 1)} WPM to reach your {target_wpm} WPM target.",
            }
        )
    elif wpm < low_target:
        recommendations.append(
            {
                "area": "pace",
                "title": f"Increase speaking pace from {wpm} WPM toward {low_target}–{high_target} WPM",
                "impact": "Medium Impact",
                "current_metric": f"{wpm} WPM ({word_count} words / {duration_seconds}s)",
                "target_metric": f"{low_target}–{high_target} WPM",
                "why_provided": f"Your measured speed of {wpm} WPM fell below {low_target} WPM, which can make transitions feel hesitant or low-energy.",
                "action_step": "Practice delivering your opening two sentences without mid-clause stops to build vocal momentum.",
                "detail": f"Increasing by ~{round(target_wpm - wpm, 1)} WPM will bring your cadence into your target zone.",
            }
        )
    else:
        recommendations.append(
            {
                "area": "pace",
                "title": f"Maintain your {wpm} WPM speaking cadence",
                "impact": "Strength",
                "current_metric": f"{wpm} WPM",
                "target_metric": f"{low_target}–{high_target} WPM",
                "why_provided": f"Your measured pace of {wpm} WPM sits squarely inside your optimal comprehension range ({low_target}–{high_target} WPM).",
                "action_step": "Keep this baseline tempo while varying pitch slightly on key takeaways.",
                "detail": "Your speaking speed supports clear comprehension without rushing.",
            }
        )

    # --- Recommendation B: Filler Words ---
    top_fillers = ", ".join(
        f'"{item["word"]}" ({item["count"]})'
        for item in (filler_breakdown or [])[:3]
        if item.get("count", 0) > 0
    )
    if filler_count > 0:
        recommendations.append(
            {
                "area": "fillers",
                "title": f"Cut filler words from {filler_rate} to ≤ 1.5 per 100 words",
                "impact": "High Impact" if filler_rate >= 2.5 else "Medium Impact",
                "current_metric": f"{filler_count} fillers ({filler_rate} / 100 words)",
                "target_metric": "≤ 1.5 fillers / 100 words",
                "why_provided": f"Detected {filler_count} filler word(s) across {word_count} words ({top_fillers or 'verbal fillers'}), which interrupts sentence clarity and authority.",
                "action_step": "Whenever you feel an 'um' or 'like' coming, close your mouth for a silent 0.8s pause before the next word.",
                "detail": f"Primary fillers detected: {top_fillers or 'common fillers'}.",
            }
        )
    else:
        recommendations.append(
            {
                "area": "fillers",
                "title": "Zero common filler words detected",
                "impact": "Strength",
                "current_metric": "0 fillers (0.0 / 100 words)",
                "target_metric": "≤ 1.5 fillers / 100 words",
                "why_provided": f"Across {word_count} spoken words, NLTK detected 0 occurrences of tracked filler words ('um', 'uh', 'like', 'you know').",
                "action_step": "Continue using clean silent transitions in longer, unscripted Q&A segments.",
                "detail": "Your delivery remained free of distracting verbal fillers.",
            }
        )

    # --- Recommendation C: Pause Analysis ---
    if duration_seconds >= 15 and total_pauses == 0:
        recommendations.append(
            {
                "area": "pauses",
                "title": "Introduce 3–5 strategic pauses per minute",
                "impact": "High Impact",
                "current_metric": f"0 pauses ≥ 0.45s in {duration_seconds}s",
                "target_metric": "0.8–1.5s pauses at key transitions",
                "why_provided": f"Librosa detected no silent pauses ≥ 0.45s during your {duration_seconds}s recording, leaving listeners little time to process ideas.",
                "action_step": "Mark two pause points in your outline and hold each for one full silent count ('one-thousand-one').",
                "detail": "Adding brief, deliberate pauses increases emphasis and vocal authority.",
            }
        )
    elif hesitant_pauses > strategic_pauses and total_pauses > 0:
        recommendations.append(
            {
                "area": "pauses",
                "title": "Convert hesitant mid-thought gaps into deliberate 1.0s pauses",
                "impact": "Medium Impact",
                "current_metric": f"{hesitant_pauses} hesitant vs. {strategic_pauses} strategic (avg {avg_pause}s)",
                "target_metric": "≥ 70% strategic pauses (0.8–2.2s)",
                "why_provided": f"Out of {total_pauses} detected pauses, {hesitant_pauses} fell outside the 0.8–2.2s deliberate range.",
                "action_step": "Group ideas into complete 8–12 word phrases and pause only at phrase boundaries.",
                "detail": "Shifting pauses to sentence boundaries makes your delivery sound more prepared.",
            }
        )
    else:
        recommendations.append(
            {
                "area": "pauses",
                "title": "Effective balance of strategic pauses",
                "impact": "Strength",
                "current_metric": f"{strategic_pauses}/{total_pauses} strategic (avg {avg_pause}s)",
                "target_metric": "0.8–2.2s strategic pauses",
                "why_provided": f"Librosa detected {total_pauses} pauses with an average length of {avg_pause}s, giving your speech clear breathing room.",
                "action_step": "Use a slightly longer 1.5s pause right before your main call-to-action.",
                "detail": "Your pause timing supports clear pacing and emphasis.",
            }
        )

    # --- Recommendation D: Grammar ---
    if grammar_status == "unavailable":
        recommendations.append(
            {
                "area": "grammar",
                "title": "Grammar check unavailable in current server environment",
                "impact": "Notice",
                "current_metric": "LanguageTool unavailable",
                "target_metric": "Java 17+ active for LanguageTool",
                "why_provided": "LanguageTool could not start on the backend server, so grammar accuracy was excluded from your overall score.",
                "action_step": "Install Java 17+ on the backend host to enable automated LanguageTool grammar suggestions.",
                "detail": "Grammar metrics are not fabricated when the checker is offline.",
            }
        )
    elif grammar_errors:
        first_issue = grammar_errors[0].get("suggestion", "")
        recommendations.append(
            {
                "area": "grammar",
                "title": f"Resolve {len(grammar_errors)} detected grammar issue(s)",
                "impact": "Medium Impact",
                "current_metric": f"{len(grammar_errors)} grammar, {len(style_notes)} style",
                "target_metric": "0 grammar errors",
                "why_provided": f"LanguageTool flagged {len(grammar_errors)} grammatical issue(s) in your transcript (e.g., {first_issue}).",
                "action_step": "Review the flagged sentences in the Grammar Analysis panel and rehearse the corrected phrasing aloud.",
                "detail": "Clean grammatical structure reinforces clarity and credibility.",
            }
        )
    else:
        recommendations.append(
            {
                "area": "grammar",
                "title": "Clean grammatical structure across transcript",
                "impact": "Strength",
                "current_metric": f"0 grammar errors ({len(style_notes)} style note(s))",
                "target_metric": "0 grammar errors",
                "why_provided": "LanguageTool found no critical grammatical errors in your transcribed speech.",
                "action_step": "Focus on concise, active-voice phrasing for even stronger impact.",
                "detail": "Your sentence construction is clear and accurate.",
            }
        )

    return {
        "overall_score": overall_score,
        "clarity_score": clarity_score,
        "pacing_score": round(pacing_score, 1),
        "conciseness_score": conciseness_score,
        "indicators": indicators,
        "recommendations": recommendations,
    }
