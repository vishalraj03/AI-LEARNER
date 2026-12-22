import logging
import uuid
from functools import lru_cache
from supabase import Client, create_client
from app.config import Settings

logger = logging.getLogger("voxora.supabase")


@lru_cache(maxsize=1)
def _get_admin_client(url: str, service_role_key: str) -> Client:
    return create_client(url, service_role_key)


def get_user_target_wpm(settings: Settings, access_token: str | None) -> int:
    """
    Fetches the authenticated user's target_wpm from public.profiles if available.
    Defaults to 145 WPM when unauthenticated or not configured.
    """
    if not settings.supabase_enabled or not access_token:
        return 145
    try:
        client = _get_admin_client(settings.supabase_url, settings.supabase_service_role_key)
        user_response = client.auth.get_user(access_token)
        auth_user = getattr(user_response, "user", None)
        if not auth_user or not getattr(auth_user, "id", None):
            return 145

        res = (
            client.table("profiles")
            .select("target_wpm")
            .eq("id", str(auth_user.id))
            .maybe_single()
            .execute()
        )
        if res.data and res.data.get("target_wpm"):
            return int(res.data["target_wpm"])
    except Exception:
        pass
    return 145


def persist_analysis_to_supabase(
    settings: Settings,
    access_token: str | None,
    analysis_payload: dict,
    audio_file_path: str | None = None,
    audio_ext: str = ".wav",
    store_audio: bool = False,
) -> tuple[str | None, str | None, bool]:
    """
    Verifies the caller's Supabase JWT and persists the calculated speech session,
    performance record, and personalized feedback rows to PostgreSQL.
    Never crashes the speech analysis pipeline if Supabase tables/buckets are not yet initialized.
    Returns (session_id, audio_path, persisted_bool).
    """
    if not settings.supabase_enabled or not access_token:
        return None, None, False

    try:
        client = _get_admin_client(settings.supabase_url, settings.supabase_service_role_key)
        user_response = client.auth.get_user(access_token)
        auth_user = getattr(user_response, "user", None)
        if not auth_user or not getattr(auth_user, "id", None):
            return None, None, False

        user_id = str(auth_user.id)
        audio_path: str | None = None

        if store_audio and audio_file_path:
            try:
                storage_key = f"{user_id}/{uuid.uuid4()}{audio_ext}"
                with open(audio_file_path, "rb") as f:
                    client.storage.from_("speech-recordings").upload(
                        path=storage_key,
                        file=f,
                        file_options={"content-type": f"audio/{audio_ext.lstrip('.')}"},
                    )
                audio_path = storage_key
            except Exception as storage_exc:
                logger.warning("Supabase audio upload skipped: %s", storage_exc)

        session_insert = {
            "user_id": user_id,
            "title": analysis_payload["title"],
            "category": analysis_payload["category"],
            "audio_path": audio_path,
            "duration_seconds": analysis_payload["duration_seconds"],
            "transcript": analysis_payload["transcript"],
            "transcript_segments": analysis_payload["transcript_segments"],
            "wpm": analysis_payload["wpm"],
            "overall_score": analysis_payload["overall_score"],
            "clarity_score": analysis_payload["clarity_score"],
            "pacing_score": analysis_payload["pacing_score"],
            "conciseness_score": analysis_payload["conciseness_score"],
            "filler_count": analysis_payload["filler_count"],
            "filler_breakdown": analysis_payload["filler_breakdown"],
            "pause_stats": analysis_payload["pause_stats"],
            "grammar_issues": analysis_payload["grammar_issues"],
            "indicators": analysis_payload["indicators"],
            "recommendations": analysis_payload["recommendations"],
            "pronunciation_status": analysis_payload["pronunciation_status"],
        }

        session_res = client.table("speech_sessions").insert(session_insert).execute()
        created_rows = session_res.data or []
        if not created_rows:
            return None, audio_path, False

        session_id = created_rows[0]["id"]

        client.table("performance_records").insert(
            {
                "user_id": user_id,
                "session_id": session_id,
                "overall_score": analysis_payload["overall_score"],
                "wpm": analysis_payload["wpm"],
                "filler_count": analysis_payload["filler_count"],
                "clarity_score": analysis_payload["clarity_score"],
            }
        ).execute()

        feedback_rows = [
            {
                "user_id": user_id,
                "session_id": session_id,
                "area": rec.get("area", "general"),
                "title": rec.get("title", ""),
                "impact": rec.get("impact", "Medium Impact"),
                "current_metric": rec.get("current_metric", ""),
                "target_metric": rec.get("target_metric", ""),
                "why_provided": rec.get("why_provided", ""),
                "action_step": rec.get("action_step", ""),
                "detail": rec.get("detail", ""),
            }
            for rec in (analysis_payload.get("recommendations") or [])
        ]
        if feedback_rows:
            client.table("personalized_feedback").insert(feedback_rows).execute()

        return session_id, audio_path, True
    except Exception as exc:
        logger.warning("Supabase persistence skipped (%s): %s", type(exc).__name__, exc)
        return None, None, False
