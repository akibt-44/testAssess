"""
extraction-service — FastAPI microservice that extracts text and known claim
fields from an uploaded document. Called internally by the backend API; not
intended to be exposed directly to end users.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel

from extractor.field_parser import parse_fields
from extractor.text_extractor import extract_text

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("extraction-service")

app = FastAPI(title="TestAssess Extraction Service", version="0.1.0")

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
ALLOWED_MIME_TYPES = {"application/pdf", "image/png", "image/jpeg", "image/tiff"}


class FieldOut(BaseModel):
    value: object
    confidence: float


class ExtractResponse(BaseModel):
    text: str
    pages: int
    fields: dict[str, FieldOut]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract", response_model=ExtractResponse)
async def extract(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=415, detail=f"Unsupported content type: {file.content_type}")

    body = await file.read()
    if len(body) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds maximum upload size")
    if not body:
        raise HTTPException(status_code=400, detail="Empty file")

    try:
        text, pages = extract_text(body, file.content_type)
    except Exception as exc:  # noqa: BLE001 — surface as a clean 422, log detail server-side
        logger.exception("Text extraction failed for %s", file.filename)
        raise HTTPException(status_code=422, detail="Could not extract text from document") from exc

    fields = parse_fields(text)

    return ExtractResponse(
        text=text,
        pages=pages,
        fields={k: FieldOut(value=v.value, confidence=v.confidence) for k, v in fields.items()},
    )
