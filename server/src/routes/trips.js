import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import Trip from '../models/Trip.js';
import { wrap, HttpError } from '../middleware/errors.js';
import { computeBudget } from '../services/budget.js';
import * as v from '../services/validate.js';
import { chatAboutTrip, generateItinerary } from '../services/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain'];
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname)),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new HttpError(400, 'Only PDF, PNG, JPG, WEBP or TXT files allowed')),
});

// Every response = trip + server-computed budget summary + chronologically sorted activities
function present(trip) {
  const t = trip.toObject();
  t.activities.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  t.budgetSummary = computeBudget(t);
  return t;
}
async function load(id) {
  const trip = await Trip.findById(id);
  if (!trip) throw new HttpError(404, 'Trip not found');
  return trip;
}

const r = Router();

// ---- Trips ----
r.get('/', wrap(async (_req, res) => {
  const trips = await Trip.find().sort({ createdAt: -1 });
  res.json(trips.map((t) => {
    const p = present(t);
    return { _id: p._id, name: p.name, startDate: p.startDate, endDate: p.endDate, currency: p.currency, budgetSummary: p.budgetSummary };
  }));
}));
r.post('/', wrap(async (req, res) => {
  const data = v.tripPayload(req.body);
  v.assertRange(data.startDate, data.endDate);
  res.status(201).json(present(await Trip.create(data)));
}));
r.get('/:id', wrap(async (req, res) => res.json(present(await load(req.params.id)))));
r.put('/:id', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const data = v.tripPayload(req.body, true);
  trip.set(data);
  v.assertRange(trip.startDate, trip.endDate);
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  trip.documents.forEach((d) => fs.rm(path.join(UPLOAD_DIR, d.filename), () => {}));
  await trip.deleteOne();
  res.status(204).end();
}));

// ---- Destinations ----
r.post('/:id/destinations', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const { placeId, name, address, lat, lng, rating, ratingCount } = req.body;
  if (!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) throw new HttpError(400, 'name, lat and lng are required');
  if (placeId && trip.destinations.some((d) => d.placeId === placeId)) throw new HttpError(409, 'Destination already added');
  trip.destinations.push({ placeId, name, address, lat: Number(lat), lng: Number(lng), rating, ratingCount, notes: '' });
  await trip.save();
  res.status(201).json(present(trip));
}));
r.patch('/:id/destinations/:destId', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const dest = trip.destinations.id(req.params.destId);
  if (!dest) throw new HttpError(404, 'Destination not found');
  if (req.body.notes !== undefined) dest.notes = String(req.body.notes).slice(0, 2000);
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id/destinations/:destId', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const dest = trip.destinations.id(req.params.destId);
  if (!dest) throw new HttpError(404, 'Destination not found');
  trip.activities.forEach((a) => { if (String(a.destinationId) === String(dest._id)) a.destinationId = null; });
  dest.deleteOne();
  await trip.save();
  res.json(present(trip));
}));

// ---- Activities (itinerary timeline + budget) ----
r.post('/:id/activities', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const { title, notes, destinationId } = req.body;
  if (!title?.trim()) throw new HttpError(400, 'title is required');
  const d = v.date(req.body.date);
  v.assertInTrip(trip, d);
  if (destinationId && !trip.destinations.id(destinationId)) throw new HttpError(400, 'Unknown destination');
  trip.activities.push({
    title: title.trim(), date: d, time: v.time(req.body.time),
    destinationId: destinationId || null,
    estimatedCost: v.cost(req.body.estimatedCost, 'estimatedCost') ?? 0,
    actualCost: v.cost(req.body.actualCost, 'actualCost'),
    notes: notes || '',
  });
  await trip.save();
  res.status(201).json(present(trip));
}));
r.patch('/:id/activities/:actId', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const a = trip.activities.id(req.params.actId);
  if (!a) throw new HttpError(404, 'Activity not found');
  const b = req.body;
  if (b.title !== undefined) { if (!b.title.trim()) throw new HttpError(400, 'title cannot be empty'); a.title = b.title.trim(); }
  if (b.date !== undefined) { v.assertInTrip(trip, v.date(b.date)); a.date = b.date; }
  if (b.time !== undefined) a.time = v.time(b.time);
  if (b.notes !== undefined) a.notes = b.notes;
  if (b.destinationId !== undefined) {
    if (b.destinationId && !trip.destinations.id(b.destinationId)) throw new HttpError(400, 'Unknown destination');
    a.destinationId = b.destinationId || null;
  }
  if (b.estimatedCost !== undefined) a.estimatedCost = v.cost(b.estimatedCost, 'estimatedCost') ?? 0;
  if (b.actualCost !== undefined) a.actualCost = v.cost(b.actualCost, 'actualCost');
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id/activities/:actId', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const a = trip.activities.id(req.params.actId);
  if (!a) throw new HttpError(404, 'Activity not found');
  a.deleteOne();
  await trip.save();
  res.json(present(trip));
}));

// ---- Travel documents ----
r.post('/:id/documents', upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'file is required');
  const trip = await load(req.params.id);
  trip.documents.push({ originalName: req.file.originalname, filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size });
  await trip.save();
  res.status(201).json(present(trip));
}));
r.get('/:id/documents/:docId/download', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const doc = trip.documents.id(req.params.docId);
  if (!doc) throw new HttpError(404, 'Document not found');
  res.download(path.join(UPLOAD_DIR, doc.filename), doc.originalName);
}));
r.delete('/:id/documents/:docId', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const doc = trip.documents.id(req.params.docId);
  if (!doc) throw new HttpError(404, 'Document not found');
  fs.rm(path.join(UPLOAD_DIR, doc.filename), () => {});
  doc.deleteOne();
  await trip.save();
  res.json(present(trip));
}));

// ---- Chatbot features ----
r.post('/:id/ai/chat', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  res.json({ reply: await chatAboutTrip(trip, req.body.history, req.body.message) });
}));
r.post('/:id/ai/generate-itinerary', wrap(async (req, res) => {
  const trip = await load(req.params.id);
  const items = await generateItinerary(trip, req.body.prompt);
  if (!items.length) throw new HttpError(502, 'AI did not produce any valid activities, try a different prompt');
  trip.activities.push(...items);
  await trip.save();
  res.status(201).json({ added: items.length, trip: present(trip) });
}));

export default r;
