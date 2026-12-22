import os
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import HTTPException, UploadFile, status

ALLOWED_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".webm", ".aac", ".flac"}


def validate_audio_upload(file: UploadFile) -> str:
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An audio file is required.",
        )

    ext = Path(file.filename).suffix.lower()
    content_type = (file.content_type or "").lower()

    if ext not in ALLOWED_EXTENSIONS and not content_type.startswith("audio/"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported audio format '{ext or content_type}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    return ext if ext in ALLOWED_EXTENSIONS else ".webm"


@asynccontextmanager
async def temporary_audio_file(file: UploadFile, max_bytes: int):
    """
    Validates, streams an uploaded audio file to a temporary path on disk,
    and guarantees cleanup after analysis completes or fails.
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
                if total_bytes > max_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Audio file exceeds the {max_bytes // (1024 * 1024)} MB limit.",
                    )
                tmp.write(chunk)

        if total_bytes == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded audio file is empty.",
            )

        yield temp_path, ext, total_bytes
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass
