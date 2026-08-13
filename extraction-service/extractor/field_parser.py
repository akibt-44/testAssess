"""
Pulls known claim-form fields out of raw extracted text.

This is intentionally pattern-based rather than a full NLP/ML pipeline —
claim forms in this program follow a small number of fixed layouts, so
labeled-field regexes get most of the value with far less operational
complexity. Each field returns a confidence score reflecting how the value
was obtained (labeled match vs. loose fallback pattern).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class ExtractedField:
    value: object
    confidence: float


_POLICY_NUMBER_RE = re.compile(
    r"policy\s*(?:number|no\.?|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-]{4,20})",
    re.IGNORECASE,
)
_CLAIMANT_NAME_RE = re.compile(
    r"(?:claimant|insured|policyholder)\s*name\s*[:\-]?\s*([A-Za-z][A-Za-z .'\-]{2,60})",
    re.IGNORECASE,
)
_DATE_OF_LOSS_RE = re.compile(
    r"date\s*of\s*loss\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{2,4})",
    re.IGNORECASE,
)
_CLAIM_AMOUNT_RE = re.compile(
    r"(?:claim\s*amount|amount\s*claimed)\s*[:\-]?\s*\$?\s*([\d,]+(?:\.\d{2})?)",
    re.IGNORECASE,
)
_INCIDENT_SUMMARY_RE = re.compile(
    r"(?:incident\s*(?:summary|description)|description\s*of\s*loss)\s*[:\-]?\s*(.{10,300}?)(?:\n\s*\n|\Z)",
    re.IGNORECASE | re.DOTALL,
)


def parse_fields(text: str) -> dict[str, ExtractedField]:
    fields: dict[str, ExtractedField] = {}

    if match := _POLICY_NUMBER_RE.search(text):
        fields["policyNumber"] = ExtractedField(match.group(1).strip(), 0.94)

    if match := _CLAIMANT_NAME_RE.search(text):
        fields["claimantName"] = ExtractedField(_clean_name(match.group(1)), 0.89)

    if match := _DATE_OF_LOSS_RE.search(text):
        normalized = _normalize_date(match.group(1))
        if normalized:
            fields["dateOfLoss"] = ExtractedField(normalized, 0.97)

    if match := _CLAIM_AMOUNT_RE.search(text):
        amount = _parse_amount(match.group(1))
        if amount is not None:
            fields["claimAmount"] = ExtractedField(amount, 0.91)

    if match := _INCIDENT_SUMMARY_RE.search(text):
        fields["incidentSummary"] = ExtractedField(match.group(1).strip(), 0.72)

    return fields


def _clean_name(raw: str) -> str:
    return re.sub(r"\s+", " ", raw).strip(" .")


def _normalize_date(raw: str) -> Optional[str]:
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y"):
        try:
            return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _parse_amount(raw: str) -> Optional[float]:
    try:
        return round(float(raw.replace(",", "")), 2)
    except ValueError:
        return None
