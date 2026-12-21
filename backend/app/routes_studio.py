"""FastAPI routes for the Interactive Learning Studio (unified AI Q&A + MCQ quiz)."""

from pathlib import Path
import gc
import tempfile

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas import (
    StudioAskRequest,
    StudioAskResponse,
    StudioQuizFeedbackItem,
    StudioQuizQuestionPublic,
    StudioQuizRequest,
    StudioQuizResponse,
    StudioQuizSubmitRequest,
    StudioQuizSubmitResponse,
    StudioSessionResponse,
)
from app.services.document_index import build_document_context
from app.services.qa_engine import answer_question_from_notes
from app.services.quiz_generator import generate_quiz_from_notes, grade_quiz_submission
from app.services.session_store import (
    QuizNotFoundError,
    SessionNotFoundError,
    studio_session_store,
)

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit
READ_CHUNK_SIZE = 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".txt"}

router = APIRouter(prefix="/api/studio", tags=["studio"])


async def _read_upload_with_limit(upload_file: UploadFile, max_bytes: int) -> bytes:
    """Read an uploaded file in chunks and enforce size and non-empty limits."""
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
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    return b"".join(chunks)


def _format_session_response(session: dict) -> StudioSessionResponse:
    doc = session["document"]
    summary = doc.get("summary") or {}
    return StudioSessionResponse(
        session_id=session["session_id"],
        filename=doc["filename"],
        file_type=doc["file_type"],
        total_sentences=doc["total_sentences"],
        unique_sentences=summary.get("unique_sentences", doc["total_sentences"]),
        key_topics=doc["key_topics"],
        short_summary=summary.get("short_summary", ""),
        messages=session["messages"],
    )


@router.post("/sessions", response_model=StudioSessionResponse)
async def create_studio_session(file: UploadFile = File(...)) -> StudioSessionResponse:
    """Upload a .pdf or .txt study document and start an Interactive Learning Studio session."""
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
    document: dict | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as temp_file:
            temp_file.write(file_bytes)
            temp_path = temp_file.name

        document = build_document_context(
            temp_file_path=temp_path,
            filename=Path(file.filename).name,
            extension=extension,
        )
    except (ValueError, FileNotFoundError) as exc:
        error_detail = str(exc)
    finally:
        if temp_path:
            gc.collect()
            Path(temp_path).unlink(missing_ok=True)

    if error_detail is not None or document is None:
        raise HTTPException(status_code=400, detail=error_detail or "Failed to process notes.")

    session = studio_session_store.create_session(document)
    return _format_session_response(session)


@router.get("/sessions/{session_id}", response_model=StudioSessionResponse)
def get_studio_session(session_id: str) -> StudioSessionResponse:
    """Fetch an existing Learning Studio session and its full conversation timeline."""
    try:
        session = studio_session_store.get_session(session_id)
    except SessionNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return _format_session_response(session)


@router.post("/sessions/{session_id}/ask", response_model=StudioAskResponse)
def ask_studio_question(
    session_id: str,
    payload: StudioAskRequest,
) -> StudioAskResponse:
    """Answer a student question grounded strictly in the session's uploaded notes."""
    try:
        session = studio_session_store.get_session(session_id)
    except SessionNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Please enter a question about your notes.")

    qa_result = answer_question_from_notes(session["document"], question)

    user_msg = studio_session_store.append_message(
        session_id,
        {
            "type": "user_question",
            "text": question,
        },
    )
    assistant_msg = studio_session_store.append_message(
        session_id,
        {
            "type": "assistant_explanation",
            "text": qa_result["answer"],
            "supporting_sentences": qa_result["supporting_sentences"],
            "found_in_notes": qa_result["found_in_notes"],
        },
    )

    return StudioAskResponse(
        session_id=session_id,
        answer=qa_result["answer"],
        supporting_sentences=qa_result["supporting_sentences"],
        found_in_notes=qa_result["found_in_notes"],
        user_message=user_msg,
        assistant_message=assistant_msg,
    )


@router.post("/sessions/{session_id}/quiz", response_model=StudioQuizResponse)
def generate_studio_quiz(
    session_id: str,
    payload: StudioQuizRequest,
) -> StudioQuizResponse:
    """Generate an interactive MCQ quiz from the session's notes and embed it in the conversation."""
    try:
        session = studio_session_store.get_session(session_id)
    except SessionNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    try:
        quiz_data = generate_quiz_from_notes(
            document=session["document"],
            num_questions=payload.num_questions,
            topic=payload.topic,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    quiz_id = quiz_data["quiz_id"]
    public_questions = quiz_data["public_questions"]
    studio_session_store.save_quiz(session_id, quiz_id, quiz_data["answer_key"])

    quiz_msg = studio_session_store.append_message(
        session_id,
        {
            "type": "quiz_block",
            "quiz_id": quiz_id,
            "topic": payload.topic,
            "questions": public_questions,
            "submitted": False,
        },
    )

    return StudioQuizResponse(
        session_id=session_id,
        quiz_id=quiz_id,
        questions=[StudioQuizQuestionPublic(**q) for q in public_questions],
        quiz_message=quiz_msg,
    )


@router.post(
    "/sessions/{session_id}/quiz/{quiz_id}/submit",
    response_model=StudioQuizSubmitResponse,
)
def submit_studio_quiz(
    session_id: str,
    quiz_id: str,
    payload: StudioQuizSubmitRequest,
) -> StudioQuizSubmitResponse:
    """Grade a student's MCQ answers server-side and append a detailed review card to the timeline."""
    try:
        session = studio_session_store.get_session(session_id)
        quiz_record = studio_session_store.get_quiz(session_id, quiz_id)
    except (SessionNotFoundError, QuizNotFoundError) as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    grade_result = grade_quiz_submission(
        answer_key=quiz_record["answer_key"],
        submitted_answers=payload.answers,
    )

    quiz_record["submitted"] = True
    quiz_record["grade_result"] = grade_result

    # Mark the matching quiz_block message as submitted for timeline persistence
    for msg in session["messages"]:
        if msg.get("type") == "quiz_block" and msg.get("quiz_id") == quiz_id:
            msg["submitted"] = True
            msg["submitted_answers"] = payload.answers
            break

    result_msg = studio_session_store.append_message(
        session_id,
        {
            "type": "quiz_result",
            "quiz_id": quiz_id,
            "score": grade_result["score"],
            "total": grade_result["total"],
            "percentage": grade_result["percentage"],
            "results": grade_result["results"],
        },
    )

    return StudioQuizSubmitResponse(
        session_id=session_id,
        quiz_id=quiz_id,
        score=grade_result["score"],
        total=grade_result["total"],
        percentage=grade_result["percentage"],
        results=[StudioQuizFeedbackItem(**item) for item in grade_result["results"]],
        result_message=result_msg,
    )
