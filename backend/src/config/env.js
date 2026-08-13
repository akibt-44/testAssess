require('dotenv').config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: parseInt(process.env.PORT || '8080', 10),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://testassess:testassess@localhost:5432/testassess',
  extractionServiceUrl: process.env.EXTRACTION_SERVICE_URL || 'http://localhost:8000',
  jwtSecret: required('JWT_SECRET', 'dev-only-change-me'),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxUploadBytes: parseInt(process.env.MAX_UPLOAD_BYTES || `${15 * 1024 * 1024}`, 10), // 15MB
  allowedMimeTypes: [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/tiff',
  ],
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
