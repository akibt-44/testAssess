from extractor.field_parser import parse_fields

SAMPLE_TEXT = """
Claim Form

Policy Number: POL-88213-A
Claimant Name: Jordan Reyes
Date of Loss: 2026-07-19
Claim Amount: $4,250.00

Incident Description: Rear-end collision in the parking lot at approximately 5pm.
Vehicle sustained rear bumper damage.
"""


def test_parses_all_known_fields():
    fields = parse_fields(SAMPLE_TEXT)

    assert fields["policyNumber"].value == "POL-88213-A"
    assert fields["claimantName"].value == "Jordan Reyes"
    assert fields["dateOfLoss"].value == "2026-07-19"
    assert fields["claimAmount"].value == 4250.00
    assert "collision" in fields["incidentSummary"].value.lower()


def test_missing_fields_are_omitted_not_defaulted():
    fields = parse_fields("This document has no recognizable claim fields at all.")
    assert fields == {}


def test_alternate_date_format_normalizes():
    fields = parse_fields("Date of Loss: 07/19/2026")
    assert fields["dateOfLoss"].value == "2026-07-19"
