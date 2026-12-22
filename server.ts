import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  clearIcdCache,
  getIcdChapters,
  getIcdEntity,
  searchIcd,
} from './src/server/whoIcdService';
import {
  checkDrugInteractions,
  clearDrugCache,
  searchOpenFdaDrugs,
} from './src/server/openFdaService';
import { translateMedicalTextToIndonesian } from './src/server/translateService';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Simple sliding-window rate limiter per IP for /api/*
const requestLog = new Map<string, number[]>();
function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'local';
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = 100;
  const timestamps = (requestLog.get(ip) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxReqs) {
    res.status(429).json({
      error: 'Terlalu banyak permintaan ke server proxy. Coba lagi dalam 1 menit.',
    });
    return;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  next();
}

app.use('/api', rateLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'medipedia-id-proxy',
    whoIcdConfigured: Boolean(process.env.WHO_CLIENT_ID && process.env.WHO_CLIENT_SECRET),
    openFdaKeyConfigured: Boolean(process.env.OPENFDA_API_KEY),
  });
});

app.get('/api/icd/chapters', async (_req, res, next) => {
  try {
    const result = await getIcdChapters();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/icd/search', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const lang = typeof req.query.lang === 'string' ? req.query.lang : 'id';
    const result = await searchIcd(q, lang);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/icd/entity/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const lang = typeof req.query.lang === 'string' ? req.query.lang : 'id';
    const result = await getIcdEntity(id, lang);
    if (!result) {
      res.status(404).json({ error: 'Entitas ICD-11 tidak ditemukan.' });
      return;
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/drug/search', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const result = await searchOpenFdaDrugs(q);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.post('/api/drug/interactions', async (req, res, next) => {
  try {
    const ingredients = Array.isArray(req.body?.ingredients) ? req.body.ingredients : [];
    const safeIngredients = ingredients.filter(
      (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0,
    );
    const result = await checkDrugInteractions(safeIngredients);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.post('/api/translate', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Teks untuk diterjemahkan tidak boleh kosong.' });
      return;
    }
    const result = await translateMedicalTextToIndonesian(text);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menerjemahkan teks.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/cache/clear', (_req, res) => {
  clearIcdCache();
  clearDrugCache();
  res.json({ ok: true, message: 'Cache memori backend dibersihkan.' });
});

const ALLOWED_PROJECT_ROOTS = ['backend-proxy', 'medipedia_app', '.github'] as const;

function collectFilesRecursively(dir: string, rootLabel: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.dart_tool' || entry.name === 'build') {
      continue;
    }
    const full = path.join(dir, entry.name);
    const rel = `${rootLabel}/${entry.name}`;
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursively(full, rel));
    } else if (entry.isFile()) {
      results.push(rel);
    }
  }
  return results;
}

app.get('/api/project-files', (_req, res) => {
  const cwd = process.cwd();
  const files = ALLOWED_PROJECT_ROOTS.flatMap((root) =>
    collectFilesRecursively(path.join(cwd, root), root),
  ).sort();
  res.json({ files });
});

app.get('/api/project-file', (req, res) => {
  const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
  const rootMatch = ALLOWED_PROJECT_ROOTS.find((r) => rawPath.startsWith(`${r}/`));
  if (!rootMatch) {
    res.status(400).json({ error: 'Path proyek tidak valid.' });
    return;
  }
  const baseDir = path.resolve(process.cwd(), rootMatch);
  const subPath = rawPath.slice(rootMatch.length + 1);
  const resolved = path.resolve(baseDir, subPath);
  if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File proyek tidak ditemukan.' });
    return;
  }
  const content = fs.readFileSync(resolved, 'utf-8');
  res.json({ path: rawPath, content });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    error: err.message || 'Terjadi kesalahan internal pada server proxy.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medipedia ID server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
