const { Pool } = require('pg');
const env = require('./env');
const logger = require('../utils/logger');

const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000,
});

pool.on('error', (err) => {
  // Errors on idle clients — must be handled or the process crashes on a
  // dropped connection that isn't actively part of a query.
  logger.error({ err }, 'Unexpected Postgres pool error on an idle client');
});

async function connectDB() {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    logger.info({ target: maskUrl(env.databaseUrl) }, 'PostgreSQL connected');
  } finally {
    client.release();
  }
  return pool;
}

// Avoid ever logging a credential-bearing connection string in full.
function maskUrl(url) {
  return url.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
}

module.exports = { pool, connectDB };
