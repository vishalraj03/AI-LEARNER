from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routers.analysis import router as analysis_router
from app.services.grammar_service import warm_language_tool
from app.services.whisper_service import load_whisper_model

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("voxora.main")

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Preloading AI models (Whisper '%s' & LanguageTool)...", settings.whisper_model_size)
    await run_in_threadpool(load_whisper_model, settings.whisper_model_size)
    await run_in_threadpool(warm_language_tool)
    logger.info("Voxora AI startup preload complete.")
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.1.0",
    description="Intelligent Speech Coach API powered by Whisper, Librosa, NLTK, and LanguageTool.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis_router)


@app.get("/")
def root():
    return {"message": "Voxora AI Backend is running", "docs": "/docs"}
