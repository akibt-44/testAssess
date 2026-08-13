/*
 * Data access layer for the `claims` table (see db/schema.sql). Kept as
 * plain parameterized SQL rather than an ORM — the query surface here is
 * small and explicit SQL keeps the JSONB field handling (extracted fields,
 * confirmed fields) straightforward.
 */
const { pool } = require('../config/db');

function mapRow(row) {
  if (!row) return null;
  return {
    claimId: row.claim_id,
    sourceFile: {
      originalName: row.original_name,
      storedPath: row.stored_path,
      mimeType: row.mime_type,
      pages: row.pages,
    },
    extractedText: row.extracted_text,
    fields: row.fields || {},
    confirmedFields: row.confirmed_fields || null,
    status: row.status,
    extractionError: row.extraction_error,
    uploadedBy: row.uploaded_by,
    confirmedBy: row.confirmed_by,
    confirmedAt: row.confirmed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createDraftClaim({ claimId, originalName, storedPath, mimeType, uploadedBy }) {
  const { rows } = await pool.query(
    `INSERT INTO claims (claim_id, original_name, stored_path, mime_type, status, uploaded_by)
     VALUES ($1, $2, $3, $4, 'draft', $5)
     RETURNING *`,
    [claimId, originalName, storedPath, mimeType, uploadedBy]
  );
  return mapRow(rows[0]);
}

async function saveExtractionResult(claimId, { extractedText, fields, pages }) {
  const { rows } = await pool.query(
    `UPDATE claims
     SET extracted_text = $2,
         fields = $3::jsonb,
         pages = $4,
         status = 'extracted',
         updated_at = now()
     WHERE claim_id = $1
     RETURNING *`,
    [claimId, extractedText, JSON.stringify(fields), pages]
  );
  return mapRow(rows[0]);
}

async function saveExtractionFailure(claimId, errorMessage) {
  const { rows } = await pool.query(
    `UPDATE claims
     SET status = 'extraction_failed', extraction_error = $2, updated_at = now()
     WHERE claim_id = $1
     RETURNING *`,
    [claimId, errorMessage]
  );
  return mapRow(rows[0]);
}

async function confirmClaim(claimId, { confirmedFields, confirmedBy }) {
  const { rows } = await pool.query(
    `UPDATE claims
     SET confirmed_fields = $2::jsonb,
         confirmed_by = $3,
         confirmed_at = now(),
         status = 'submitted',
         updated_at = now()
     WHERE claim_id = $1
     RETURNING *`,
    [claimId, JSON.stringify(confirmedFields), confirmedBy]
  );
  return mapRow(rows[0]);
}

async function getClaimById(claimId) {
  const { rows } = await pool.query('SELECT * FROM claims WHERE claim_id = $1', [claimId]);
  return mapRow(rows[0]);
}

async function listClaims({ page, limit, status }) {
  const offset = (page - 1) * limit;
  const params = [];
  let where = '';

  if (status) {
    params.push(status);
    where = `WHERE status = $${params.length}`;
  }

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT claim_id, original_name, mime_type, pages, fields, confirmed_fields,
            status, uploaded_by, confirmed_by, confirmed_at, created_at, updated_at
     FROM claims
     ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const countParams = status ? [status] : [];
  const countWhere = status ? 'WHERE status = $1' : '';
  const { rows: countRows } = await pool.query(
    `SELECT COUNT(*)::int AS total FROM claims ${countWhere}`,
    countParams
  );

  return {
    items: rows.map(mapRow),
    total: countRows[0].total,
    page,
    limit,
  };
}

module.exports = {
  createDraftClaim,
  saveExtractionResult,
  saveExtractionFailure,
  confirmClaim,
  getClaimById,
  listClaims,
};
