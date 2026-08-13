const fs = require('fs');
const FormData = require('form-data');
const axios = require('axios');
const Claim = require('../models/Claim');
const env = require('../config/env');
const logger = require('../utils/logger');

const extractionClient = axios.create({
  baseURL: env.extractionServiceUrl,
  timeout: 30000,
});

function generateClaimId() {
  const year = new Date().getFullYear();
  const seq = Math.floor(100000 + Math.random() * 900000);
  return `CLM-${year}-${seq}`;
}

async function uploadClaim(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded (field name: "document")' });
  }

  const claimId = generateClaimId();

  const claim = await Claim.create({
    claimId,
    sourceFile: {
      originalName: req.file.originalname,
      storedPath: req.file.path,
      mimeType: req.file.mimetype,
    },
    status: 'uploaded',
    uploadedBy: req.user?.sub || 'anonymous',
  });

  // Extraction happens out-of-band so the upload call returns quickly; the
  // client polls GET /api/claims/:claimId for status.
  runExtraction(claim).catch((err) => {
    logger.error({ err, claimId }, 'Extraction pipeline failed');
  });

  return res.status(202).json({
    claimId: claim.claimId,
    status: claim.status,
    message: 'Upload accepted, extraction in progress',
  });
}

async function runExtraction(claim) {
  claim.status = 'extracting';
  await claim.save();

  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(claim.sourceFile.storedPath), {
      filename: claim.sourceFile.originalName,
      contentType: claim.sourceFile.mimeType,
    });

    const { data } = await extractionClient.post('/extract', form, {
      headers: form.getHeaders(),
    });

    claim.extractedText = data.text || '';
    claim.fields = normalizeFields(data.fields || {});
    claim.sourceFile.pages = data.pages || 1;
    claim.status = 'extracted';
  } catch (err) {
    claim.status = 'extraction_failed';
    claim.extractionError = err.message;
  }

  await claim.save();
}

// Defensive normalization: the extraction service is a separate,
// independently-deployed component — never trust its response shape blindly.
function normalizeFields(rawFields) {
  const KNOWN_FIELDS = ['policyNumber', 'claimantName', 'dateOfLoss', 'claimAmount', 'incidentSummary'];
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

async function getClaim(req, res, next) {
  const claim = await Claim.findOne({ claimId: req.params.claimId }).lean();
  if (!claim) {
    return res.status(404).json({ error: 'Claim not found' });
  }
  return res.json(claim);
}

async function listClaims(req, res, next) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);

  const [items, total] = await Promise.all([
    Claim.find({}, { extractedText: 0 })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Claim.countDocuments(),
  ]);

  return res.json({ items, total, page, limit });
}

module.exports = { uploadClaim, getClaim, listClaims };
