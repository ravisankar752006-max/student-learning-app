"""FastAPI entry point connecting file uploads to the extraction and NLP pipeline."""

from contextlib import asynccontextmanager
import os
from pathlib import Path
import gc
import tempfile

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.routes_auth import router as auth_router
from app.routes_studio import router as studio_router
from app.schemas import HealthResponse, SummaryResponse
from app.services.auth_db import init_auth_db
from app.services.pdf_extractor import extract_text_from_pdf
from app.services.txt_extractor import extract_text_from_txt
from app.services.preprocessor import preprocess_text
from app.services.summarizer import summarize_text

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit
READ_CHUNK_SIZE = 1024 * 1024  # Read 1 MB at a time
ALLOWED_EXTENSIONS = {".pdf", ".txt"}

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "https://student-learning-app-six.vercel.app",
]

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN")
if FRONTEND_ORIGIN:
    ALLOWED_ORIGINS.append(FRONTEND_ORIGIN)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize required backend resources safely on application startup."""
    init_auth_db()
    yield


app = FastAPI(
    title="AI Notes Summarization API",
    description="Extractive NLP summarization and authentication service for The Learning Studio.",
    version="1.0.0",
    lifespan=lifespan,
)

# Explicit localhost frontend origins for CORS compatibility.
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(studio_router)


async def _read_upload_with_limit(upload_file: UploadFile, max_bytes: int) -> bytes:
    """Read an uploaded file in chunks and reject files exceeding max_bytes or empty files."""
    chunks: list[bytes] = []
    total_bytes = 0

    while True:
        chunk = await upload_file.read(READ_CHUNK_SIZE)
        if not chunk:
            break

        total_bytes += len(chunk)
        if total_bytes > max_bytes:
            raise HTTPException(
                status_code=413,
                detail="Uploaded file exceeds the 10 MB maximum size limit.",
            )
        chunks.append(chunk)

    if total_bytes == 0:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty.",
        )

    return b"".join(chunks)


def _extract_and_summarize(temp_file_path: str, extension: str) -> dict:
    """Run Phase 2 extraction/preprocessing and Day 4 summarization on a saved file."""
    if extension == ".pdf":
        raw_text = extract_text_from_pdf(temp_file_path)
    else:
        raw_text = extract_text_from_txt(temp_file_path)

    clean_text = preprocess_text(raw_text)
    return summarize_text(clean_text)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health status."""
    return HealthResponse(
        status="ok",
        service="AI Notes Summarization API",
    )


@app.post("/api/summarize", response_model=SummaryResponse)
async def summarize_uploaded_notes(file: UploadFile = File(...)) -> SummaryResponse:
    """Accept a .pdf or .txt file upload and return short and detailed summaries."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing uploaded filename.")

    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Only .pdf and .txt files are allowed.",
        )

    try:
        file_bytes = await _read_upload_with_limit(file, MAX_FILE_SIZE_BYTES)
    finally:
        await file.close()

    temp_path: str | None = None
    error_detail: str | None = None
    try:
        # Close the temporary file handle before opening it with PyMuPDF on Windows.
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as temp_file:
            temp_file.write(file_bytes)
            temp_path = temp_file.name

        summary_result = _extract_and_summarize(temp_path, extension)
    except (ValueError, FileNotFoundError) as exc:
        error_detail = str(exc)
    finally:
        if temp_path:
            # Release any stream references held in PyMuPDF exception frames on Windows.
            gc.collect()
            Path(temp_path).unlink(missing_ok=True)

    if error_detail is not None:
        raise HTTPException(status_code=400, detail=error_detail)

    return SummaryResponse(
        filename=Path(file.filename).name,
        file_type=extension.lstrip("."),
        short_summary=summary_result["short_summary"],
        detailed_summary=summary_result["detailed_summary"],
        total_sentences=summary_result["total_sentences"],
        unique_sentences=summary_result["unique_sentences"],
        short_sentence_count=summary_result["short_sentence_count"],
        detailed_sentence_count=summary_result["detailed_sentence_count"],
    )
