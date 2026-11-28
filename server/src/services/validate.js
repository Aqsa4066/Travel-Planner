import { HttpError } from '../middleware/errors.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cost(value, field) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `${field} must be a non-negative number`);
  return n;
}
export function date(value, field = 'date') {
  if (!DATE_RE.test(value || '') || Number.isNaN(Date.parse(value))) throw new HttpError(400, `${field} must be YYYY-MM-DD`);
  return value;
}
export function time(value) {
  if (!value) return '09:00';
  if (!TIME_RE.test(value)) throw new HttpError(400, 'time must be HH:mm');
  return value;
}
export function tripPayload(body, partial = false) {
  const out = {};
  if (!partial || body.name !== undefined) {
    if (!body.name?.trim()) throw new HttpError(400, 'name is required');
    out.name = body.name.trim();
  }
  if (!partial || body.startDate !== undefined) out.startDate = date(body.startDate, 'startDate');
  if (!partial || body.endDate !== undefined) out.endDate = date(body.endDate, 'endDate');
  if (body.budget !== undefined) out.budget = cost(body.budget, 'budget') ?? 0;
  if (body.currency) out.currency = String(body.currency).slice(0, 3).toUpperCase();
  return out;
}
export function assertRange(start, end) {
  if (start > end) throw new HttpError(400, 'endDate must be on or after startDate');
}
export function assertInTrip(trip, d) {
  if (d < trip.startDate || d > trip.endDate) throw new HttpError(400, `date must be within the trip (${trip.startDate} to ${trip.endDate})`);
}
