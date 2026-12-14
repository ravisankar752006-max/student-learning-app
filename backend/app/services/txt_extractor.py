"""Plain text (.txt) extraction service."""

from pathlib import Path


def extract_text_from_txt(file_path: str) -> str:
    """
    Read text content from a UTF-8 encoded .txt file.

    Args:
        file_path: Path to the .txt file.

    Returns:
        Raw text content read from the file.

    Raises:
        FileNotFoundError: If the file does not exist.
        ValueError: If the file is not a .txt file, is empty,
                    or cannot be decoded as UTF-8.
    """
    path = Path(file_path)

    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"TXT file not found: {file_path}")

    if path.suffix.lower() != ".txt":
        raise ValueError(f"Expected a .txt file, but got '{path.suffix or 'no extension'}'.")

    try:
        raw_text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError(
            f"Could not decode '{path.name}' as UTF-8 text. "
            "Please make sure the file is saved with UTF-8 encoding."
        ) from exc
    except OSError as exc:
        raise ValueError(f"Error reading file '{path.name}': {exc}") from exc

    if not raw_text.strip():
        raise ValueError(f"The TXT file '{path.name}' is empty or contains only whitespace.")

    return raw_text
