import { Router } from 'express';
import {
  getChapters,
  getIcdEntityById,
  searchIcdEntities,
} from '../services/whoIcdService.js';

const router = Router();

router.get('/chapters', async (_req, res, next) => {
  try {
    const data = await getChapters();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const lang = typeof req.query.lang === 'string' ? req.query.lang : 'id';
    const data = await searchIcdEntities(q, lang);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/entity/:id', async (req, res, next) => {
  try {
    const lang = typeof req.query.lang === 'string' ? req.query.lang : 'id';
    const data = await getIcdEntityById(req.params.id, lang);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
