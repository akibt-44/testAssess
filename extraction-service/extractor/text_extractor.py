"""
Raw text extraction from an uploaded claim-form document.

Text-layer PDFs are read directly via pdfplumber. Anything without a usable
text layer (scanned PDFs, plain images) falls back to Tesseract OCR via
pytesseract. Both paths return the same shape: (full_text, page_count).
"""

from __future__ import annotations

import io
import logging

import pdfplumber
import pytesseract
from PIL import Image

logger = logging.getLogger("extraction-service")

MIN_CHARS_FOR_TEXT_LAYER = 20  # below this, treat the page as "no usable text layer"


def extract_text(file_bytes: bytes, mime_type: str) -> tuple[str, int]:
    if mime_type == "application/pdf":
        return _extract_from_pdf(file_bytes)
    if mime_type in ("image/png", "image/jpeg", "image/tiff"):
        return _extract_from_image(file_bytes), 1
    raise ValueError(f"Unsupported mime type for extraction: {mime_type}")


def _extract_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    pages_text: list[str] = []

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            if len(text.strip()) < MIN_CHARS_FOR_TEXT_LAYER:
                # No usable text layer on this page (likely a scanned image
                # embedded in the PDF) — fall back to OCR on its rendered image.
                logger.info("Page has no usable text layer, falling back to OCR")
                image = page.to_image(resolution=300).original
                text = pytesseract.image_to_string(image)
            pages_text.append(text)

    return "\n".join(pages_text), len(pages_text)


def _extract_from_image(file_bytes: bytes) -> str:
    image = Image.open(io.BytesIO(file_bytes))
    return pytesseract.image_to_string(image)
