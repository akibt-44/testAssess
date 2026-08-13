# TestAssess — Claim Form Intake & Extraction Service

## Problem statement

Insurance operations teams receive claim forms as scanned/uploaded documents
(PDF or image) in inconsistent formats. Staff currently open each document
manually to find the claimant name, policy number, date of loss, incident
description, and claimed amount, then re-key them into the claims system.
This is slow and error-prone.

**Goal:** build a service that lets a user upload a claim form document,
automatically extracts and organizes the text on the page, pulls out the
known claim fields into a structured payload, and stores that payload in a
database — so the claims team works from a searchable record instead of a
raw scanned file.

## Architecture

```
                 ┌─────────────────────┐
   Upload        │   backend (Node/    │       ┌──────────────────────┐
  (PDF/image) ──▶│   Express) API      │──────▶│ extraction-service     │
                 │   POST /api/claims  │  HTTP │ (Python/FastAPI)       │
                 │                      │◀──────│ text extraction +     │
                 │                      │ JSON  │ field parsing          │
                 └─────────┬────────────┘       └───────────┬────────────┘
                           │                                  │
                           ▼                                  │ raw text +
                 ┌─────────────────────┐                       │ confidence
                 │  MongoDB             │◀──────────────────────┘
                 │  claims collection   │      normalized field payload
                 └─────────────────────┘
```

- **backend/** — Node.js/Express API. Accepts the uploaded file, forwards it
  to the extraction service, validates and normalizes the returned payload,
  and persists the claim record (raw text + structured fields + original
  file reference) to MongoDB.
- **extraction-service/** — Python/FastAPI microservice. Extracts raw text
  from PDF/image uploads (`pdfplumber` for text PDFs, `pytesseract` OCR for
  image/scanned pages) and parses known claim fields (policy number,
  claimant name, date of loss, claim amount, incident description) out of
  that text using field-specific patterns, returning a structured JSON
  payload with a per-field confidence score.
- **infra/** — Docker Compose for local dev, Kubernetes manifests and a
  minimal Terraform stack for a cloud deployment (app services + object
  storage for uploaded originals + managed MongoDB).
- **db/** — MongoDB collection schema/index definitions for the `claims`
  collection.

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
  "status": "extracted",
  "createdAt": "2026-08-13T00:00:00.000Z"
}
```

## Running locally

```bash
docker compose -f infra/docker-compose.yml up --build
# backend:            http://localhost:8080
# extraction-service:  http://localhost:8000
# mongo:               localhost:27017
```

## Status

Initial scaffold — see `backend/`, `extraction-service/`, `infra/`, `db/`.
Intended to be pushed to the internal GitLab remote for further build-out and
SnapCT scanning once this scaffold is reviewed.
