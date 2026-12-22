import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  whoClientId: (process.env.WHO_CLIENT_ID || '').trim(),
  whoClientSecret: (process.env.WHO_CLIENT_SECRET || '').trim(),
  openFdaApiKey: (process.env.OPENFDA_API_KEY || '').trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '*').trim(),
};
