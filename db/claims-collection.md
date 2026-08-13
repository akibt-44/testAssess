# `claims` collection

MongoDB is schemaless at the storage layer; the authoritative shape lives in
`backend/src/models/Claim.js` (Mongoose schema). This doc records the indexes
and access patterns for anyone working on the DB layer directly.

## Indexes

| Index | Purpose |
|---|---|
| `{ claimId: 1 }` unique | Primary external lookup key (`GET /api/claims/:claimId`) |
| `{ status: 1 }` | Filtering claims stuck in `extracting` / `extraction_failed` |
| `{ createdAt: -1 }` | Default sort for the claims list endpoint |
| `{ "fields.policyNumber.value": 1 }` | Look up claims by extracted policy number |

## Retention note

`sourceFile.storedPath` currently points at local/mounted disk (see
`UPLOAD_DIR` in `backend/.env.example`). The Terraform stack provisions an S3
bucket (`infra/terraform/main.tf`) intended to replace local disk storage
before any real deployment — original uploaded documents should never live
only on ephemeral container storage.
