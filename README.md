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

## Running locally (Windows, PowerShell) — Docker Compose, recommended

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```powershell
cd C:\SONAR\TestAssess\infra
copy .env.example .env
notepad .env    # set POSTGRES_PASSWORD and JWT_SECRET to anything non-empty
docker compose up --build
```

Then open **http://localhost:5173** in your browser. The UI fetches a
short-lived dev token from the backend automatically (`ENABLE_DEV_AUTH`
defaults to on — see `backend/src/routes/devAuth.js`) so there's no login
step for local/demo use. **Set `ENABLE_DEV_AUTH=false` before any shared or
real deployment.**

```
frontend:            http://localhost:5173   <- open this in a browser
backend:              http://localhost:8080
extraction-service:    http://localhost:8000
postgres:              localhost:5432
```

First run will take a few minutes (image builds + `npm ci` + `pip install`).
`docker compose logs -f backend` / `frontend` / `extraction-service` if
something doesn't come up.

## Running locally without Docker

Needs Node.js 20+, Python 3.12+, and a local PostgreSQL 16 instance.

```powershell
# 1. Database
psql -U postgres -c "CREATE DATABASE testassess;"
psql -U postgres -d testassess -f C:\SONAR\TestAssess\db\schema.sql

# 2. Extraction service (needs Tesseract OCR installed and on PATH for the
#    OCR fallback path — text-layer PDFs work without it)
cd C:\SONAR\TestAssess\extraction-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000

# 3. Backend (new terminal)
cd C:\SONAR\TestAssess\backend
copy .env.example .env
notepad .env    # set DATABASE_URL to your local Postgres, JWT_SECRET to anything
npm install
npm run dev

# 4. Frontend (new terminal)
cd C:\SONAR\TestAssess\frontend
copy .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173**.

## Status

Scaffold complete: backend (Postgres-backed), extraction service, and the
review/confirm UI are all in place. Intended to be pushed to the internal
GitLab remote for further build-out and SnapCT scanning once this scaffold
is reviewed.
