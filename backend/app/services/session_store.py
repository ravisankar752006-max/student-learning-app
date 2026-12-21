"""Thread-safe bounded in-memory store for Interactive Learning Studio sessions."""

from collections import OrderedDict
from datetime import datetime, timezone
import secrets
import threading

MAX_ACTIVE_SESSIONS = 50


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class SessionNotFoundError(KeyError):
    """Raised when a requested learning session does not exist."""


class QuizNotFoundError(KeyError):
    """Raised when a requested quiz does not exist inside a session."""


class LearningSessionStore:
    """Bounded LRU in-memory store holding active learning sessions."""

    def __init__(self, max_sessions: int = MAX_ACTIVE_SESSIONS) -> None:
        self._max_sessions = max_sessions
        self._lock = threading.Lock()
        self._sessions: OrderedDict[str, dict] = OrderedDict()

    def create_session(self, document: dict) -> dict:
        """Create a new learning session for one uploaded document."""
        session_id = f"sess_{secrets.token_hex(8)}"
        now = _utc_now_iso()

        topics_preview = ", ".join(document["key_topics"][:4])
        welcome_text = (
            f'Loaded "{document["filename"]}" ({document["total_sentences"]} sentences). '
            + (
                f"Key topics detected: {topics_preview}. "
                if topics_preview
                else ""
            )
            + "Ask any question about your notes or generate an interactive quiz right here."
        )

        welcome_msg = {
            "id": f"msg_{secrets.token_hex(6)}",
            "type": "system",
            "text": welcome_text,
            "timestamp": now,
        }

        session = {
            "session_id": session_id,
            "created_at": now,
            "document": document,
            "messages": [welcome_msg],
            "quizzes": {},  # quiz_id -> {answer_key, submitted, grade_result}
        }

        with self._lock:
            self._sessions[session_id] = session
            self._sessions.move_to_end(session_id)
            while len(self._sessions) > self._max_sessions:
                self._sessions.popitem(last=False)

        return session

    def get_session(self, session_id: str) -> dict:
        """Return an existing session or raise SessionNotFoundError."""
        with self._lock:
            session = self._sessions.get(session_id)
            if session is None:
                raise SessionNotFoundError(f"Learning session '{session_id}' was not found.")
            self._sessions.move_to_end(session_id)
            return session

    def append_message(self, session_id: str, message: dict) -> dict:
        """Append a typed event message to the session's conversation timeline."""
        with self._lock:
            session = self._sessions.get(session_id)
            if session is None:
                raise SessionNotFoundError(f"Learning session '{session_id}' was not found.")
            msg_with_meta = {
                "id": f"msg_{secrets.token_hex(6)}",
                "timestamp": _utc_now_iso(),
                **message,
            }
            session["messages"].append(msg_with_meta)
            self._sessions.move_to_end(session_id)
            return msg_with_meta

    def save_quiz(self, session_id: str, quiz_id: str, answer_key: dict[str, dict]) -> None:
        """Store server-side answer key for a generated quiz."""
        with self._lock:
            session = self._sessions.get(session_id)
            if session is None:
                raise SessionNotFoundError(f"Learning session '{session_id}' was not found.")
            session["quizzes"][quiz_id] = {
                "answer_key": answer_key,
                "submitted": False,
                "grade_result": None,
            }

    def get_quiz(self, session_id: str, quiz_id: str) -> dict:
        """Retrieve a quiz record from a session."""
        with self._lock:
            session = self._sessions.get(session_id)
            if session is None:
                raise SessionNotFoundError(f"Learning session '{session_id}' was not found.")
            quiz = session["quizzes"].get(quiz_id)
            if quiz is None:
                raise QuizNotFoundError(f"Quiz '{quiz_id}' was not found in this session.")
            return quiz


studio_session_store = LearningSessionStore()
