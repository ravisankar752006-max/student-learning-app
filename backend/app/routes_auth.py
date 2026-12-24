"""FastAPI authentication routes: register, login, current user, and logout."""

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.schemas import (
    AuthResponse,
    GoogleLoginRequest,
    LoginRequest,
    MessageResponse,
    OtpRequest,
    OtpRequestResponse,
    OtpVerifyRequest,
    RegisterRequest,
    UserPublic,
)
from app.services.auth_service import (
    AuthValidationError,
    DuplicateEmailError,
    InvalidCredentialsError,
    InvalidSessionError,
    authenticate_google_user,
    authenticate_user,
    get_user_by_token,
    register_user,
    revoke_session,
)
from app.services.otp_service import request_email_otp, verify_email_otp

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _extract_bearer_token(authorization: str | None = Header(default=None)) -> str:
    """Extract the opaque token from an 'Authorization: Bearer <token>' header."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format. Expected 'Bearer <token>'.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return parts[1].strip()


def get_current_user(token: str = Depends(_extract_bearer_token)) -> UserPublic:
    """Dependency that validates the Bearer token and returns the authenticated user."""
    try:
        user_data = get_user_by_token(token)
    except InvalidSessionError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    return UserPublic(**user_data)


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest) -> AuthResponse:
    """Register a new user account and issue a 24-hour Bearer session."""
    try:
        result = register_user(
            full_name=payload.full_name,
            email=payload.email,
            password=payload.password,
        )
    except AuthValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except DuplicateEmailError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    return AuthResponse(
        access_token=result["access_token"],
        token_type=result["token_type"],
        expires_at=result["expires_at"],
        user=UserPublic(**result["user"]),
        is_new_user=bool(result.get("is_new_user", True)),
        welcome_email_sent=bool(result.get("welcome_email_sent", False)),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    """Authenticate an existing user and issue a Bearer session."""
    try:
        result = authenticate_user(
            email=payload.email,
            password=payload.password,
            remember_me=payload.remember_me,
        )
    except AuthValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    return AuthResponse(
        access_token=result["access_token"],
        token_type=result["token_type"],
        expires_at=result["expires_at"],
        user=UserPublic(**result["user"]),
    )


@router.post("/google", response_model=AuthResponse)
def google_login(payload: GoogleLoginRequest) -> AuthResponse:
    """Authenticate or provision a user via Google Sign-In (GIS JWT or email) and issue a Bearer session."""
    try:
        result = authenticate_google_user(
            credential=payload.credential,
            email=payload.email,
            full_name=payload.full_name,
            remember_me=payload.remember_me,
        )
    except AuthValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    return AuthResponse(
        access_token=result["access_token"],
        token_type=result["token_type"],
        expires_at=result["expires_at"],
        user=UserPublic(**result["user"]),
        is_new_user=bool(result.get("is_new_user", False)),
        welcome_email_sent=bool(result.get("welcome_email_sent", False)),
    )


@router.post("/otp/request", response_model=OtpRequestResponse)
def request_otp(payload: OtpRequest) -> OtpRequestResponse:
    """Generate and send a 6-digit email verification OTP."""
    try:
        result = request_email_otp(
            email=payload.email,
            full_name=payload.full_name,
        )
    except AuthValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return OtpRequestResponse(**result)


@router.post("/otp/verify", response_model=AuthResponse)
def verify_otp(payload: OtpVerifyRequest) -> AuthResponse:
    """Verify the 6-digit email OTP, persist user login details to MongoDB/SQLite, and issue a session."""
    try:
        result = verify_email_otp(
            email=payload.email,
            otp=payload.otp,
            full_name=payload.full_name,
            remember_me=payload.remember_me,
        )
    except AuthValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    return AuthResponse(
        access_token=result["access_token"],
        token_type=result["token_type"],
        expires_at=result["expires_at"],
        user=UserPublic(**result["user"]),
        is_new_user=bool(result.get("is_new_user", False)),
        welcome_email_sent=bool(result.get("welcome_email_sent", False)),
    )


@router.get("/me", response_model=UserPublic)
def read_current_user(current_user: UserPublic = Depends(get_current_user)) -> UserPublic:
    """Return public profile details for the currently authenticated user."""
    return current_user


@router.post("/logout", response_model=MessageResponse)
def logout(token: str = Depends(_extract_bearer_token)) -> MessageResponse:
    """Revoke the active Bearer session on the server."""
    try:
        revoke_session(token)
    except InvalidSessionError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    return MessageResponse(message="Logged out successfully.")
