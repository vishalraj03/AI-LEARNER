import librosa
import numpy as np


def analyze_acoustics(file_path: str, min_pause_sec: float = 0.40) -> dict:
    """
    Loads audio once at 16kHz mono float32, normalizes gain for consistent
    silence detection across quiet/loud microphones, calculates exact duration
    and pause intervals, and returns the decoded waveform for Whisper reuse.
    """
    y, sr = librosa.load(file_path, sr=16000, mono=True, dtype=np.float32)
    duration_seconds = float(librosa.get_duration(y=y, sr=sr))

    if duration_seconds <= 0 or y.size == 0:
        return {
            "audio_array": np.zeros(0, dtype=np.float32),
            "duration_seconds": 0,
            "duration_label": "0m 00s",
            "pause_stats": {
                "total_pauses": 0,
                "total_pause_seconds": 0.0,
                "avg_pause_seconds": 0.0,
                "strategic_pauses": 0,
                "hesitant_pauses": 0,
            },
            "pause_intervals": [],
        }

    peak = float(np.max(np.abs(y)))
    y_norm = (y / peak).astype(np.float32) if peak > 1e-6 else y

    # Split into non-silent speech intervals with adaptive-friendly top_db=25
    intervals = librosa.effects.split(
        y_norm,
        top_db=25,
        frame_length=2048,
        hop_length=512,
    )

    pause_durations: list[float] = []
    pause_intervals: list[dict] = []

    for i in range(1, len(intervals)):
        prev_end = intervals[i - 1][1] / sr
        curr_start = intervals[i][0] / sr
        gap = curr_start - prev_end
        if gap >= min_pause_sec:
            pause_durations.append(gap)
            pause_intervals.append(
                {
                    "start": round(prev_end, 2),
                    "end": round(curr_start, 2),
                    "duration": round(gap, 2),
                }
            )

    total_pauses = len(pause_durations)
    total_pause_sec = round(float(np.sum(pause_durations)), 2) if pause_durations else 0.0
    avg_pause_sec = round(float(np.mean(pause_durations)), 2) if pause_durations else 0.0

    # Pauses between 0.75s and 2.2s are strategic/deliberate; shorter/longer lean hesitant
    strategic = sum(1 for d in pause_durations if 0.75 <= d <= 2.2)
    hesitant = total_pauses - strategic

    rounded_duration = max(1, int(round(duration_seconds)))
    mins, secs = divmod(rounded_duration, 60)

    return {
        "audio_array": y_norm,
        "duration_seconds": rounded_duration,
        "duration_label": f"{mins}m {secs:02d}s",
        "pause_stats": {
            "total_pauses": total_pauses,
            "total_pause_seconds": total_pause_sec,
            "avg_pause_seconds": avg_pause_sec,
            "strategic_pauses": strategic,
            "hesitant_pauses": hesitant,
        },
        "pause_intervals": pause_intervals,
    }
