const fs = require('fs');
const FormData = require('form-data');
const axios = require('axios');
const claimsRepository = require('../repositories/claimsRepository');
const env = require('../config/env');
const logger = require('../utils/logger');

const extractionClient = axios.create({
  baseURL: env.extractionServiceUrl,
  timeout: 30000,
});

const KNOWN_FIELDS = ['policyNumber', 'claimantName', 'dateOfLoss', 'claimAmount', 'incidentSummary'];

function generateClaimId() {
  const year = new Date().getFullYear();
  const seq = Math.floor(100000 + Math.random() * 900000);
  return `CLM-${year}-${seq}`;
}

// Upload is synchronous end-to-end: the client sees a single request that
// returns once extraction has run, so the UI can show the extracted fields
// immediately next to the uploaded document rather than polling for status.
// The row is persisted as soon as the file lands (status: draft) so nothing
// is lost if extraction fails partway through; it only becomes a permanent,
// confirmed record once the user reviews and submits it (see confirmClaim).
async function uploadClaim(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded (field name: "document")' });
  }

  const claimId = generateClaimId();

  let claim = await claimsRepository.createDraftClaim({
    claimId,
    originalName: req.file.originalname,
    storedPath: req.file.path,
    mimeType: req.file.mimetype,
    uploadedBy: req.user?.sub || 'anonymous',
  });

  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(claim.sourceFile.storedPath), {
      filename: claim.sourceFile.originalName,
      contentType: claim.sourceFile.mimeType,
    });

    const { data } = await extractionClient.post('/extract', form, {
      headers: form.getHeaders(),
    });

    claim = await claimsRepository.saveExtractionResult(claimId, {
      extractedText: data.text || '',
      fields: normalizeFields(data.fields || {}),
      pages: data.pages || 1,
    });
  } catch (err) {
    logger.error({ err, claimId }, 'Extraction failed');
    claim = await claimsRepository.saveExtractionFailure(claimId, err.message);
  }

  const status = claim.status === 'extraction_failed' ? 422 : 200;
  return res.status(status).json(claim);
}

// Defensive normalization: the extraction service is a separate,
// independently-deployed component — never trust its response shape blindly.
function normalizeFields(rawFields) {
  const normalized = {};

  for (const key of KNOWN_FIELDS) {
    const field = rawFields[key];
    if (field && typeof field === 'object' && 'value' in field) {
      normalized[key] = {
        value: field.value,
        confidence: typeof field.confidence === 'number' ? clamp(field.confidence, 0, 1) : null,
      };
    }
  }

  return normalized;
}

function clamp(n, min, max) {
  return Math.min(Math.max(n, min), max);
}

// User-reviewed/edited fields, submitted from the UI's confirm step. This is
// the point at which a claim becomes a permanent record — draft/extracted
// rows are working state, not the source of truth.
async function confirmClaim(req, res, next) {
  const existing = await claimsRepository.getClaimById(req.params.claimId);
  if (!existing) {
    return res.status(404).json({ error: 'Claim not found' });
  }
  if (existing.status === 'submitted') {
    return res.status(409).json({ error: 'Claim was already submitted' });
  }

  const confirmedFields = {};
  for (const key of KNOWN_FIELDS) {
    const incoming = req.body?.fields?.[key];
    if (incoming && 'value' in incoming) {
      confirmedFields[key] = { value: incoming.value, edited: incoming.value !== existing.fields?.[key]?.value };
    }
  }

  const claim = await claimsRepository.confirmClaim(req.params.claimId, {
    confirmedFields,
    confirmedBy: req.user?.sub || 'anonymous',
  });

  return res.json(claim);
}

async function getClaim(req, res, next) {
  const claim = await claimsRepository.getClaimById(req.params.claimId);
  if (!claim) {
    return res.status(404).json({ error: 'Claim not found' });
  }
  return res.json(claim);
}

async function listClaims(req, res, next) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const status = req.query.status;

  const result = await claimsRepository.listClaims({ page, limit, status });
  return res.json(result);
}

module.exports = { uploadClaim, confirmClaim, getClaim, listClaims };
