"""PDF text extraction service using PyMuPDF."""

from pathlib import Path
import pymupdf


def extract_text_from_pdf(file_path: str) -> str:
    """
    Extract text from every page of a PDF file in page order.

    Args:
        file_path: Path to the .pdf file.

    Returns:
        Extracted text from all pages combined in order.

    Raises:
        FileNotFoundError: If the file does not exist.
        ValueError: If the file is not a PDF, is corrupted, is password-protected,
                    has 0 pages, or contains no extractable text.
    """
    path = Path(file_path)

    if not path.exists() or not path.is_file():
        raise FileNotFoundError(f"PDF file not found: {file_path}")

    if path.suffix.lower() != ".pdf":
        raise ValueError(f"Expected a .pdf file, but got '{path.suffix or 'no extension'}'.")

    try:
        with pymupdf.open(path) as document:
            if document.needs_pass:
                raise ValueError("This PDF is password-protected and cannot be read.")

            if len(document) == 0:
                raise ValueError("The PDF file has 0 pages and contains no content.")

            extracted_pages = []
            for page in document:
                page_text = page.get_text("text")
                if page_text and page_text.strip():
                    extracted_pages.append(page_text)

    except pymupdf.FileDataError as exc:
        raise ValueError(f"Invalid or corrupted PDF file: {path.name}") from exc
    except RuntimeError as exc:
        raise ValueError(f"Unable to read PDF file '{path.name}': {exc}") from exc

    if not extracted_pages:
        raise ValueError(
            "No extractable text was found in this PDF. "
            "It may be an empty document or a scanned/image-only PDF."
        )

    return "\n\n".join(extracted_pages)
