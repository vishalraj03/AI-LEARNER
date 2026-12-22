import logging
from functools import lru_cache
import numpy as np
import torch
import whisper

logger = logging.getLogger("voxora.whisper")

FILLER_PRESERVING_PROMPT = (
    "Um, uh, er, ah, hmm, like, you know, I mean, basically, actually, well, so. "
    "Good morning everyone, let us begin."
)


@lru_cache(maxsize=2)
def load_whisper_model(model_size: str):
    device = "cuda" if torch.cuda.is_available() else "cpu"
    logger.info("Loading Whisper model '%s' on device '%s'...", model_size, device)
    model = whisper.load_model(model_size, device=device)
    logger.info("Whisper model '%s' ready.", model_size)
    return model


def transcribe_audio(
    audio_source: str | np.ndarray,
    model_size: str = "base",
) -> dict:
    """
    Transcribes a pre-decoded 16kHz float32 NumPy waveform using a filler-preserving
    prompt and word-level timestamps for accurate pause & filler alignment.
    """
    if isinstance(audio_source, np.ndarray) and audio_source.size == 0:
        return {"text": "", "language": "en", "segments": [], "words": []}

    model = load_whisper_model(model_size)
    use_fp16 = torch.cuda.is_available()

    result = model.transcribe(
        audio_source,
        fp16=use_fp16,
        beam_size=2,
        best_of=1,
        language="en",
        word_timestamps=True,
        initial_prompt=FILLER_PRESERVING_PROMPT,
        condition_on_previous_text=False,
    )

    text = (result.get("text") or "").strip()
    segments = []
    words = []

    for seg in result.get("segments", []):
        seg_text = (seg.get("text") or "").strip()
        if seg_text:
            segments.append(
                {
                    "start": float(seg.get("start", 0.0)),
                    "end": float(seg.get("end", 0.0)),
                    "text": seg_text,
                }
            )
        for w in seg.get("words", []) or []:
            w_text = (w.get("word") or "").strip()
            if w_text:
                words.append(
                    {
                        "word": w_text,
                        "start": float(w.get("start", 0.0)),
                        "end": float(w.get("end", 0.0)),
                        "probability": float(w.get("probability", 1.0)),
                    }
                )

    return {
        "text": text,
        "language": result.get("language", "en"),
        "segments": segments,
        "words": words,
    }
