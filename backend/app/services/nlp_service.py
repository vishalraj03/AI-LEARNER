import re
from nltk.tokenize import RegexpTokenizer

VOCAL_FILLERS = {"um", "umm", "uh", "uhh", "er", "erm", "ah", "ahh", "hmm"}
DISCOURSE_ADVERBS = {"basically", "actually", "literally"}
MULTI_FILLERS = ("you know", "i mean", "sort of", "kind of")
LIKE_NON_FILLER_PREV = {
    "would", "could", "should", "will", "do", "does", "did", "don't", "doesn't",
    "didn't", "i", "we", "they", "you", "he", "she", "it", "look", "looks",
    "looked", "feel", "feels", "felt", "seem", "seems", "seemed", "sound",
    "sounds", "sounded", "to", "not", "something", "anything", "nothing",
}

_word_tokenizer = RegexpTokenizer(r"[A-Za-z0-9']+")


def _normalize_token(token: str) -> str:
    return re.sub(r"^[^A-Za-z0-9']+|[^A-Za-z0-9']+$", "", token).lower()


def _is_filler_word(norm_word: str, prev_norm: str, raw_word: str) -> bool:
    if not norm_word:
        return False
    if norm_word in VOCAL_FILLERS:
        return True
    if norm_word in DISCOURSE_ADVERBS:
        return True
    if norm_word == "like" and prev_norm not in LIKE_NON_FILLER_PREV:
        # Comma-delimited or hesitation "like"
        if raw_word.endswith(",") or prev_norm in VOCAL_FILLERS or prev_norm == "":
            return True
    return False


def analyze_nlp(
    transcript: str,
    whisper_segments: list[dict],
    duration_seconds: int,
    whisper_words: list[dict] | None = None,
) -> dict:
    """
    Calculates word count, speaking speed (WPM), context-aware filler counts,
    and builds inline highlighted transcript segments using word-level timestamps
    so mid-sentence pauses and fillers are accurately marked.
    """
    clean_text = (transcript or "").strip()
    if not clean_text:
        return {
            "word_count": 0,
            "wpm": 0.0,
            "filler_count": 0,
            "filler_breakdown": [],
            "transcript_segments": [],
        }

    tokens = _word_tokenizer.tokenize(clean_text)
    word_count = len(tokens)
    minutes = max(duration_seconds / 60.0, 1.0 / 60.0)
    wpm = round(word_count / minutes, 1) if word_count > 0 else 0.0

    breakdown_map: dict[str, int] = {}
    lowered = clean_text.lower()

    for phrase in MULTI_FILLERS:
        matches = re.findall(rf"\b{re.escape(phrase)}\b", lowered)
        if matches:
            breakdown_map[phrase] = len(matches)

    transcript_segments: list[dict] = []

    if whisper_words:
        prev_end = None
        prev_norm = ""
        for idx, w_obj in enumerate(whisper_words):
            raw = w_obj["word"]
            start = w_obj["start"]
            end = w_obj["end"]
            norm = _normalize_token(raw)

            if prev_end is not None:
                gap = start - prev_end
                if gap >= 0.45:
                    transcript_segments.append(
                        {"text": f"[pause {gap:.1f}s]", "type": "pause"}
                    )
                else:
                    transcript_segments.append({"text": " ", "type": "normal"})

            # Check multi-word phrase match starting at current index
            next_norm = (
                _normalize_token(whisper_words[idx + 1]["word"])
                if idx + 1 < len(whisper_words)
                else ""
            )
            two_word = f"{norm} {next_norm}".strip()

            if two_word in MULTI_FILLERS:
                transcript_segments.append({"text": raw, "type": "filler"})
            elif _is_filler_word(norm, prev_norm, raw):
                breakdown_map[norm] = breakdown_map.get(norm, 0) + 1
                transcript_segments.append({"text": raw, "type": "filler"})
            else:
                transcript_segments.append({"text": raw, "type": "normal"})

            prev_end = end
            prev_norm = norm
    else:
        for i, tok in enumerate(tokens):
            norm = tok.lower()
            prev_norm = tokens[i - 1].lower() if i > 0 else ""
            if _is_filler_word(norm, prev_norm, tok):
                breakdown_map[norm] = breakdown_map.get(norm, 0) + 1
        transcript_segments.append({"text": clean_text, "type": "normal"})

    filler_breakdown = [
        {"word": k, "count": v}
        for k, v in sorted(breakdown_map.items(), key=lambda item: item[1], reverse=True)
    ]
    filler_count = sum(item["count"] for item in filler_breakdown)

    return {
        "word_count": word_count,
        "wpm": wpm,
        "filler_count": filler_count,
        "filler_breakdown": filler_breakdown,
        "transcript_segments": transcript_segments,
    }
