import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import drugRoutes from './routes/drugRoutes.js';
import icdRoutes from './routes/icdRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.allowedOrigins === '*' ? true : env.allowedOrigins.split(','),
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimiter({ windowMs: 60_000, max: 90 }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'medipedia-id-backend-proxy',
    whoConfigured: Boolean(env.whoClientId && env.whoClientSecret),
    openFdaKeyConfigured: Boolean(env.openFdaApiKey),
  });
});

app.use('/api/icd', icdRoutes);
app.use('/api/drug', drugRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
