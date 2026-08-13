const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const pinoHttp = require('pino-http');

const env = require('./config/env');
const { connectDB } = require('./config/db');
const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');

const claimsRouter = require('./routes/claims');
const healthRouter = require('./routes/health');
const devAuthRouter = require('./routes/devAuth');

async function main() {
  await connectDB();

  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(pinoHttp({ logger }));

  app.use('/health', healthRouter);
  app.use('/api/claims', claimsRouter);

  if (env.enableDevAuth) {
    logger.warn('ENABLE_DEV_AUTH is on — /api/dev/token issues unauthenticated JWTs. Do not enable this outside local/demo use.');
    app.use('/api/dev', devAuthRouter);
  }

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);

  app.listen(env.port, () => {
    logger.info({ port: env.port }, 'testassess-backend listening');
  });
}

main().catch((err) => {
  logger.error({ err }, 'Fatal startup error');
  process.exit(1);
});
