from concurrent.futures import ThreadPoolExecutor
import logging
import os
import tempfile
import time
import uuid
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from app.config import Settings, get_settings
from app.schemas.speech import SpeechAnalysisResponse
from app.services.acoustic_service import analyze_acoustics
from app.services.audio_manager import temporary_audio_file, validate_audio_upload
from app.services.grammar_service import check_grammar
from app.services.nlp_service import analyze_nlp
from app.services.scoring_service import compute_scores_and_recommendations
from app.services.supabase_service import (
    get_user_target_wpm,
    persist_analysis_to_supabase,
)
from app.services.whisper_service import transcribe_audio

logger = logging.getLogger("voxora.analysis")
router = APIRouter(prefix="/api/v1", tags=["Speech Analysis"])

_executor = ThreadPoolExecutor(max_workers=2)
_jobs: dict[str, dict] = {}


def _execute_pipeline(
    temp_path: str,
    ext: str,
    title: str,
    category: str,
    store_audio: bool,
    access_token: str | None,
    settings: Settings,
    job_id: str | None = None,
) -> SpeechAnalysisResponse:
    def set_stage(stage: str, label: str):
        if job_id and job_id in _jobs:
            _jobs[job_id]["stage"] = stage
            _jobs[job_id]["stage_label"] = label

    t_start = time.perf_counter()

    # Stage 1: Librosa acoustic load + pause detection (single decode)
    set_stage("processing_audio", "Processing audio waveform & pauses")
    t0 = time.perf_counter()
    acoustic = analyze_acoustics(temp_path)
    t1 = time.perf_counter()
    logger.info("[%s] Librosa acoustics: %.2fs (duration=%ss)", job_id or "sync", t1 - t0, acoustic["duration_seconds"])

    # Stage 2: Whisper transcription on pre-decoded 16kHz float32 waveform
    set_stage("transcribing", "Transcribing speech with Whisper AI")
    whisper_out = transcribe_audio(
        acoustic["audio_array"],
        model_size=settings.whisper_model_size,
    )
    t2 = time.perf_counter()
    logger.info("[%s] Whisper '%s' transcription: %.2fs", job_id or "sync", settings.whisper_model_size, t2 - t1)

    # Stage 3: NLTK NLP + LanguageTool grammar
    set_stage("analyzing_voice", "Analyzing speaking speed, fillers & grammar")
    nlp_out = analyze_nlp(
        transcript=whisper_out["text"],
        whisper_segments=whisper_out["segments"],
        duration_seconds=acoustic["duration_seconds"],
        whisper_words=whisper_out.get("words"),
    )
    grammar_out = check_grammar(whisper_out["text"])
    t3 = time.perf_counter()
    logger.info("[%s] NLP & Grammar: %.2fs", job_id or "sync", t3 - t2)

    # Stage 4: Scoring & personalized recommendations
    set_stage("generating_results", "Generating personalized coaching insights")
    target_wpm = get_user_target_wpm(settings, access_token)
    scoring_out = compute_scores_and_recommendations(
        word_count=nlp_out["word_count"],
        duration_seconds=acoustic["duration_seconds"],
        wpm=nlp_out["wpm"],
        filler_count=nlp_out["filler_count"],
        pause_stats=acoustic["pause_stats"],
        grammar_status=grammar_out["grammar_status"],
        grammar_issues=grammar_out["grammar_issues"],
        filler_breakdown=nlp_out["filler_breakdown"],
        target_wpm=target_wpm,
    )

    payload = {
        "title": title,
        "category": category,
        "duration_seconds": acoustic["duration_seconds"],
        "duration_label": acoustic["duration_label"],
        "word_count": nlp_out["word_count"],
        "wpm": nlp_out["wpm"],
        "overall_score": scoring_out["overall_score"],
        "clarity_score": scoring_out["clarity_score"],
        "pacing_score": scoring_out["pacing_score"],
        "conciseness_score": scoring_out["conciseness_score"],
        "filler_count": nlp_out["filler_count"],
        "filler_breakdown": nlp_out["filler_breakdown"],
        "pause_stats": acoustic["pause_stats"],
        "transcript": whisper_out["text"],
        "transcript_segments": nlp_out["transcript_segments"],
        "grammar_status": grammar_out["grammar_status"],
        "grammar_issues": grammar_out["grammar_issues"],
        "indicators": scoring_out["indicators"],
        "recommendations": scoring_out["recommendations"],
        "pronunciation_status": "unavailable",
    }

    session_id, audio_path, persisted = persist_analysis_to_supabase(
        settings=settings,
        access_token=access_token,
        analysis_payload=payload,
        audio_file_path=temp_path,
        audio_ext=ext,
        store_audio=store_audio,
    )
    t_end = time.perf_counter()
    logger.info("[%s] Total pipeline completed in %.2fs", job_id or "sync", t_end - t_start)

    return SpeechAnalysisResponse(
        id=session_id,
        audio_path=audio_path,
        persisted_to_supabase=persisted,
        **payload,
    )


def _run_background_job(
    job_id: str,
    temp_path: str,
    ext: str,
    title: str,
    category: str,
    store_audio: bool,
    access_token: str | None,
    settings: Settings,
):
    try:
        result = _execute_pipeline(
            temp_path=temp_path,
            ext=ext,
            title=title,
            category=category,
            store_audio=store_audio,
            access_token=access_token,
            settings=settings,
            job_id=job_id,
        )
        _jobs[job_id]["status"] = "completed"
        _jobs[job_id]["stage"] = "completed"
        _jobs[job_id]["stage_label"] = "Analysis complete"
        _jobs[job_id]["result"] = result.model_dump()
    except Exception as exc:
        logger.exception(
            "[%s] Background analysis failed at stage '%s' (%s: %s)",
            job_id,
            _jobs.get(job_id, {}).get("stage", "unknown"),
            type(exc).__name__,
            exc,
        )
        _jobs[job_id]["status"] = "failed"
        _jobs[job_id]["stage"] = "failed"
        _jobs[job_id]["stage_label"] = "Analysis failed"
        _jobs[job_id]["error"] = "Speech analysis pipeline failed. Check backend logs for details."
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass


@router.get("/health")
def health_check(settings: Settings = Depends(get_settings)):
    return {
        "status": "ok",
        "service": settings.app_name,
        "whisper_model": settings.whisper_model_size,
        "supabase_configured": settings.supabase_enabled,
    }


@router.post("/analyze/start")
async def start_analysis_job(
    file: UploadFile = File(...),
    title: str = Form("Speech Practice Session"),
    category: str = Form("General Practice"),
    store_audio: bool = Form(False),
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
):
    """
    Validates & saves the uploaded audio file, queues non-blocking analysis in
    the worker threadpool, and immediately returns a job_id for stage polling.
    """
    ext = validate_audio_upload(file)
    temp_path = None
    total_bytes = 0

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            temp_path = tmp.name
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > settings.max_audio_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Audio file exceeds the {settings.max_audio_size_mb} MB limit.",
                    )
                tmp.write(chunk)

        if total_bytes == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded audio file is empty.",
            )
    except Exception:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass
        raise

    clean_title = (title or "Speech Practice Session").strip() or "Speech Practice Session"
    clean_category = (category or "General Practice").strip() or "General Practice"

    access_token: str | None = None
    if authorization and authorization.lower().startswith("bearer "):
        access_token = authorization.split(" ", 1)[1].strip()

    job_id = str(uuid.uuid4())
    _jobs[job_id] = {
        "job_id": job_id,
        "status": "running",
        "stage": "processing_audio",
        "stage_label": "Processing audio waveform & pauses",
        "result": None,
        "error": None,
    }

    _executor.submit(
        _run_background_job,
        job_id,
        temp_path,
        ext,
        clean_title,
        clean_category,
        store_audio,
        access_token,
        settings,
    )

    return {"job_id": job_id, "status": "running", "stage": "processing_audio"}


@router.get("/analyze/status/{job_id}")
def get_analysis_job_status(job_id: str):
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis job not found.",
        )
    return job


@router.post("/analyze", response_model=SpeechAnalysisResponse)
async def analyze_speech(
    file: UploadFile = File(...),
    title: str = Form("Speech Practice Session"),
    category: str = Form("General Practice"),
    store_audio: bool = Form(False),
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
):
    """
    Synchronous endpoint preserved for direct API clients; executes CPU-bound
    analysis inside FastAPI's threadpool so the event loop stays responsive.
    """
    clean_title = (title or "Speech Practice Session").strip() or "Speech Practice Session"
    clean_category = (category or "General Practice").strip() or "General Practice"

    access_token: str | None = None
    if authorization and authorization.lower().startswith("bearer "):
        access_token = authorization.split(" ", 1)[1].strip()

    async with temporary_audio_file(file, settings.max_audio_bytes) as (temp_path, ext, _size):
        try:
            return await run_in_threadpool(
                _execute_pipeline,
                temp_path,
                ext,
                clean_title,
                clean_category,
                store_audio,
                access_token,
                settings,
                None,
            )
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception(
                "[sync] analyze_speech failed (%s: %s)",
                type(exc).__name__,
                exc,
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Speech analysis pipeline failed. Check backend logs for details.",
            ) from exc
