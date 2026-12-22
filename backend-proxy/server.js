import app from './src/app.js';
import { env } from './src/config/env.js';

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Medipedia ID Backend Proxy berjalan di port ${env.port}`);
});
