"""Pydantic response schemas for the AI Notes Summarization FastAPI backend."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Response model for the GET /health endpoint."""

    status: str
    service: str


class SummaryResponse(BaseModel):
    """Response model for the POST /api/summarize endpoint."""

    filename: str
    file_type: str
    short_summary: str
    detailed_summary: str
    total_sentences: int
    unique_sentences: int
    short_sentence_count: int
    detailed_sentence_count: int


class RegisterRequest(BaseModel):
    """Request body for POST /api/auth/register."""

    full_name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    """Request body for POST /api/auth/login."""

    email: str
    password: str
    remember_me: bool = False


class GoogleLoginRequest(BaseModel):
    """Request body for POST /api/auth/google (accepts Google GIS JWT credential or local fallback)."""

    credential: str | None = None
    email: str | None = None
    full_name: str | None = None
    remember_me: bool = True


class OtpRequest(BaseModel):
    """Request body for POST /api/auth/otp/request."""

    email: str
    full_name: str | None = None


class OtpRequestResponse(BaseModel):
    """Response model for POST /api/auth/otp/request."""

    email: str
    message: str
    expires_in_minutes: int
    delivery_mode: str
    dev_otp: str | None = None
    database: str


class OtpVerifyRequest(BaseModel):
    """Request body for POST /api/auth/otp/verify."""

    email: str
    otp: str
    full_name: str | None = None
    remember_me: bool = True


class UserPublic(BaseModel):
    """Public user representation (never includes password hashes)."""

    id: int
    full_name: str
    email: str
    created_at: str
    avatar_url: str | None = None
    default_avatar_url: str | None = None


class AuthResponse(BaseModel):
    """Response model for successful registration or login."""

    access_token: str
    token_type: str
    expires_at: str
    user: UserPublic
    is_new_user: bool = False
    welcome_email_sent: bool = False


class MessageResponse(BaseModel):
    """Simple status message response (e.g., logout)."""

    message: str


class StudioAskRequest(BaseModel):
    """Request body for POST /api/studio/sessions/{session_id}/ask."""

    question: str


class StudioQuizRequest(BaseModel):
    """Request body for POST /api/studio/sessions/{session_id}/quiz."""

    num_questions: int = 5
    topic: str | None = None


class StudioQuizSubmitRequest(BaseModel):
    """Request body for POST /api/studio/sessions/{session_id}/quiz/{quiz_id}/submit."""

    answers: dict[str, int]


class StudioQuizQuestionPublic(BaseModel):
    """Public MCQ structure sent to the client (never includes correct_index)."""

    id: str
    prompt: str
    options: list[str]


class StudioQuizFeedbackItem(BaseModel):
    """Per-question grading feedback returned after quiz submission."""

    question_id: str
    prompt: str
    selected_index: int | None
    selected_option: str | None
    correct_index: int
    correct_option: str
    is_correct: bool
    explanation: str


class StudioSessionResponse(BaseModel):
    """Response model for creating or retrieving a Learning Studio session."""

    session_id: str
    filename: str
    file_type: str
    total_sentences: int
    unique_sentences: int
    key_topics: list[str]
    short_summary: str
    messages: list[dict]


class StudioAskResponse(BaseModel):
    """Response model for grounded Q&A inside a Learning Studio session."""

    session_id: str
    answer: str
    supporting_sentences: list[str]
    found_in_notes: bool
    user_message: dict
    assistant_message: dict


class StudioQuizResponse(BaseModel):
    """Response model for generating an interactive MCQ block in the session."""

    session_id: str
    quiz_id: str
    questions: list[StudioQuizQuestionPublic]
    quiz_message: dict


class StudioQuizSubmitResponse(BaseModel):
    """Response model for server-side MCQ grading and review."""

    session_id: str
    quiz_id: str
    score: int
    total: int
    percentage: int
    results: list[StudioQuizFeedbackItem]
    result_message: dict
