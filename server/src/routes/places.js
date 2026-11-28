import { Router } from 'express';
import { wrap, HttpError } from '../middleware/errors.js';
import { searchPlaces } from '../services/places.js';

const r = Router();
r.get('/search', wrap(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) throw new HttpError(400, 'q must be at least 2 characters');
  res.json(await searchPlaces(q));
}));
export default r;
