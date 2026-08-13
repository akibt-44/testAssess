const mongoose = require('mongoose');

const FieldSchema = new mongoose.Schema(
  {
    value: mongoose.Schema.Types.Mixed,
    confidence: { type: Number, min: 0, max: 1 },
  },
  { _id: false }
);

const ClaimSchema = new mongoose.Schema(
  {
    claimId: { type: String, required: true, unique: true, index: true },
    sourceFile: {
      originalName: { type: String, required: true },
      storedPath: { type: String, required: true },
      mimeType: { type: String, required: true },
      pages: { type: Number, default: 1 },
    },
    extractedText: { type: String, default: '' },
    fields: {
      policyNumber: FieldSchema,
      claimantName: FieldSchema,
      dateOfLoss: FieldSchema,
      claimAmount: FieldSchema,
      incidentSummary: FieldSchema,
    },
    status: {
      type: String,
      enum: ['uploaded', 'extracting', 'extracted', 'extraction_failed', 'reviewed'],
      default: 'uploaded',
      index: true,
    },
    extractionError: { type: String },
    uploadedBy: { type: String },
  },
  { timestamps: true }
);

ClaimSchema.index({ 'fields.policyNumber.value': 1 });
ClaimSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Claim', ClaimSchema);
