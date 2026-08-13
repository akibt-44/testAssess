# TestAssess — Claim Form Intake & Extraction Service

## Problem statement

Insurance operations teams receive claim forms as scanned/uploaded documents
(PDF or image) in inconsistent formats. Staff currently open each document
manually to find the claimant name, policy number, date of loss, incident
description, and claimed amount, then re-key them into the claims system.
This is slow and error-prone.

**Goal:** build a service that lets a user upload a claim form document
through a UI, watch it get scanned and organized in real time, review the
extracted fields side-by-side with the original document, correct anything
the extraction got wrong, and — only on explicit confirmation — persist the
final record to the database.

## Architecture

```
   ┌───────────────────────┐        ┌─────────────────────┐        ┌────────────────────────┐
   │  frontend (React/Vite)│───────▶│  backend (Node/      │──────▶│  extraction-service      │
   │  upload · review ·     │◀───────│  Express) API         │◀──────│  (Python/FastAPI)         │
   │  confirm & submit       │  JSON  │  POST /api/claims      │ JSON  │  text extraction + OCR +   │
   └───────────────────────┘        │  POST /:id/confirm      │       │  field parsing              │
                                     └──────────┬────────────┘       └────────────────────────┘
                                                │
                                                ▼
                                     ┌─────────────────────┐
                                     │  PostgreSQL           │
                                     │  claims table          │
                                     └─────────────────────┘
```

- **frontend/** — React/Vite single-page app. Animated drag-and-drop upload,
  a side-by-side view (original document next to the extracted, editable
  fields with per-field confidence badges) while a claim is under review,
  and an animated confirm/submit step. A running history of submitted claims
  updates live underneath.
- **backend/** — Node.js/Express API. Accepts the uploaded file, forwards it
  to the extraction service, stores a working `draft`/`extracted` row
  immediately (so nothing is lost if extraction fails), and only writes the
  final `submitted` record once the user reviews and confirms it from the UI.
- **extraction-service/** — Python/FastAPI microservice. Extracts raw text
  from PDF/image uploads (`pdfplumber` for text PDFs, `pytesseract` OCR for
  image/scanned pages) and parses known claim fields (policy number,
  claimant name, date of loss, claim amount, incident description) out of
  that text using field-specific patterns, returning a structured JSON
  payload with a per-field confidence score.
- **infra/** — Docker Compose for local dev (Postgres + extraction-service +
  backend + frontend), Kubernetes manifests, and a minimal Terraform stack
  for a cloud deployment (app services + object storage for uploaded
  originals + managed RDS Postgres).
- **db/** — PostgreSQL schema (`schema.sql`) for the `claims` table.

## Claim lifecycle

```
upload ──▶ draft ──▶ extracted ──▶ (user reviews/edits in the UI) ──▶ submitted
                  └─▶ extraction_failed (still visible, user can retry or fill fields manually)
```

Only a `submitted` claim carries `confirmedFields` — the record the claims
team actually acts on. `fields` (the raw extraction output) is preserved
alongside it so a reviewer can always see what the system originally read
versus what a human confirmed.

## Claim payload shape

```json
{
  "claimId": "CLM-2026-000123",
  "sourceFile": {
    "originalName": "claim_form_scan_04.pdf",
    "storedPath": "uploads/2026/08/CLM-2026-000123.pdf",
    "mimeType": "application/pdf",
    "pages": 2
  },
  "extractedText": "raw OCR/text-layer output, all pages concatenated...",
  "fields": {
    "policyNumber":   { "value": "POL-88213-A", "confidence": 0.94 },
    "claimantName":   { "value": "Jordan Reyes", "confidence": 0.89 },
    "dateOfLoss":     { "value": "2026-07-19",   "confidence": 0.97 },
    "claimAmount":    { "value": 4250.00,        "confidence": 0.91 },
    "incidentSummary":{ "value": "Rear-end collision, parking lot", "confidence": 0.72 }
  },
  "confirmedFields": null,
  "status": "extracted",
  "createdAt": "2026-08-13T00:00:00.000Z"
}
```

## Running locally

```bash
cd infra
cp ../backend/.env.example .env   # then set POSTGRES_PASSWORD and JWT_SECRET
docker compose up --build
# frontend:            http://localhost:5173
# backend:              http://localhost:8080
# extraction-service:    http://localhost:8000
# postgres:              localhost:5432
```

Without Docker: run `db/schema.sql` against a local Postgres instance, then
`npm install && npm run dev` in `backend/`, `pip install -r requirements.txt
&& uvicorn app:app --reload` in `extraction-service/`, and `npm install &&
npm run dev` in `frontend/`.

## Status

Scaffold complete: backend (Postgres-backed), extraction service, and the
review/confirm UI are all in place. Intended to be pushed to the internal
GitLab remote for further build-out and SnapCT scanning once this scaffold
is reviewed.
