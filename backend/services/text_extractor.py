import io
import logging

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".pptx", ".txt", ".doc"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


def validate_file(file_obj) -> None:
    """Raise ValueError if file fails size or type checks."""
    if file_obj.size > MAX_FILE_SIZE:
        raise ValueError(f"File too large ({file_obj.size // (1024*1024)} MB). Maximum is 20 MB.")

    name = file_obj.name.lower()
    ext = "." + name.rsplit(".", 1)[-1] if "." in name else ""
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type '{ext}'. Supported: PDF, DOCX, PPTX, TXT."
        )


def extract_text(file_path: str, filename: str) -> str:
    """Extract plain text from a file on disk. Returns empty string on failure."""
    name = filename.lower()
    try:
        if name.endswith(".pdf"):
            return _extract_pdf(file_path)
        elif name.endswith(".docx") or name.endswith(".doc"):
            return _extract_docx(file_path)
        elif name.endswith(".pptx"):
            return _extract_pptx(file_path)
        elif name.endswith(".txt"):
            return _extract_txt(file_path)
        else:
            return _extract_txt(file_path)
    except Exception as exc:
        logger.warning("Text extraction failed for %s: %s", filename, exc)
        return ""


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    """
    Split text into chunks of approximately chunk_size words with overlap.
    Falls back to paragraph splitting when text is short.
    """
    if not text or not text.strip():
        return []

    # Try paragraph-based chunking first
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    if not paragraphs:
        paragraphs = [text.strip()]

    # If the entire text fits in one chunk, return it as-is
    words = text.split()
    if len(words) <= chunk_size:
        return [text.strip()]

    chunks = []
    current_words: list[str] = []

    for para in paragraphs:
        para_words = para.split()
        if len(current_words) + len(para_words) > chunk_size and current_words:
            chunks.append(" ".join(current_words))
            current_words = current_words[-overlap:] if overlap else []
        current_words.extend(para_words)

    if current_words:
        chunks.append(" ".join(current_words))

    return chunks if chunks else [text.strip()]


# ------------------------------------------------------------------ #
# Format-specific extractors                                           #
# ------------------------------------------------------------------ #

def _extract_pdf(path: str) -> str:
    try:
        import pdfplumber
        text_parts = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
        if text_parts:
            return "\n\n".join(text_parts)
    except Exception:
        pass

    # Fallback to PyMuPDF
    try:
        import fitz
        text_parts = []
        with fitz.open(path) as doc:
            for page in doc:
                text_parts.append(page.get_text())
        return "\n\n".join(text_parts)
    except Exception:
        pass

    return ""


def _extract_docx(path: str) -> str:
    from docx import Document
    doc = Document(path)
    parts = []
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text.strip())
    # Also extract table cell text
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                parts.append(row_text)
    return "\n\n".join(parts)


def _extract_pptx(path: str) -> str:
    from pptx import Presentation
    prs = Presentation(path)
    parts = []
    for slide in prs.slides:
        slide_texts = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    text = "".join(run.text for run in para.runs).strip()
                    if text:
                        slide_texts.append(text)
        if slide_texts:
            parts.append("\n".join(slide_texts))
    return "\n\n".join(parts)


def _extract_txt(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()
