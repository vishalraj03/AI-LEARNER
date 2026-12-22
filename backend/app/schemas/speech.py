from typing import Literal
from pydantic import BaseModel, Field


class FillerBreakdownItem(BaseModel):
    word: str
    count: int


class PauseStats(BaseModel):
    total_pauses: int
    total_pause_seconds: float
    avg_pause_seconds: float
    strategic_pauses: int
    hesitant_pauses: int


class TranscriptSegment(BaseModel):
    text: str
    type: Literal["normal", "filler", "pause"]


class GrammarIssue(BaseModel):
    original: str
    suggestion: str
    severity: Literal["grammar", "style", "clean", "unavailable"]


class IndicatorItem(BaseModel):
    metric: str
    score: float
    benchmark: float


class RecommendationItem(BaseModel):
    area: str = "general"
    title: str
    impact: Literal["High Impact", "Medium Impact", "Strength", "Notice"]
    current_metric: str = ""
    target_metric: str = ""
    why_provided: str = ""
    action_step: str = ""
    detail: str


class SpeechAnalysisResponse(BaseModel):
    id: str | None = None
    title: str
    category: str
    duration_seconds: int
    duration_label: str
    word_count: int
    wpm: float
    overall_score: float
    clarity_score: float
    pacing_score: float
    conciseness_score: float
    filler_count: int
    filler_breakdown: list[FillerBreakdownItem] = Field(default_factory=list)
    pause_stats: PauseStats
    transcript: str
    transcript_segments: list[TranscriptSegment] = Field(default_factory=list)
    grammar_status: Literal["available", "unavailable"] = "available"
    grammar_issues: list[GrammarIssue] = Field(default_factory=list)
    indicators: list[IndicatorItem] = Field(default_factory=list)
    recommendations: list[RecommendationItem] = Field(default_factory=list)
    pronunciation_status: Literal["unavailable"] = "unavailable"
    persisted_to_supabase: bool = False
    audio_path: str | None = None
