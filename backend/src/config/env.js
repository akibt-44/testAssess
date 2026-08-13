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
  // Issues a JWT with no real login flow — exists purely so the UI is usable
  // out of the box for local/demo runs. Defaults ON so `docker compose up`
  // works immediately; MUST be set to "false" before any shared/real
  // deployment (see infra/k8s/backend-deployment.yaml config notes).
  enableDevAuth: process.env.ENABLE_DEV_AUTH !== 'false',
};
