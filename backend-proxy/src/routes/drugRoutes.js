import { Router } from 'express';
import {
  matchDrugInteractions,
  searchDrugLabels,
} from '../services/openFdaService.js';

const router = Router();

router.get('/search', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const data = await searchDrugLabels(q);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/interactions', async (req, res, next) => {
  try {
    const ingredients = Array.isArray(req.body?.ingredients) ? req.body.ingredients : [];
    const data = await matchDrugInteractions(ingredients);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
