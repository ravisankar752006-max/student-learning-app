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


class UserPublic(BaseModel):
    """Public user representation (never includes password hashes)."""

    id: int
    full_name: str
    email: str
    created_at: str


class AuthResponse(BaseModel):
    """Response model for successful registration or login."""

    access_token: str
    token_type: str
    expires_at: str
    user: UserPublic


class MessageResponse(BaseModel):
    """Simple status message response (e.g., logout)."""

    message: str
