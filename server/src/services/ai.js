import { HttpError } from '../middleware/errors.js';

async function callClaude({ system, messages, maxTokens = 1500 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new HttpError(503, 'ANTHROPIC_API_KEY is not configured on the server');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: maxTokens,
      system,
      messages,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, data?.error?.message || 'AI request failed');
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

function tripContext(trip) {
  return JSON.stringify({
    name: trip.name, startDate: trip.startDate, endDate: trip.endDate,
    budget: trip.budget, currency: trip.currency,
    destinations: trip.destinations.map((d) => ({ name: d.name, address: d.address, rating: d.rating, notes: d.notes })),
    activities: trip.activities.map((a) => ({ title: a.title, date: a.date, time: a.time, estimatedCost: a.estimatedCost, actualCost: a.actualCost })),
  });
}

// FEATURE 1: Context-aware travel assistant chatbot
export async function chatAboutTrip(trip, history, message) {
  if (!message?.trim()) throw new HttpError(400, 'message is required');
  const msgs = [...(history || []).slice(-10).filter((m) => ['user', 'assistant'].includes(m.role) && m.content), { role: 'user', content: message }];
  return callClaude({
    system: `You are a friendly, concise travel assistant inside a trip-planner app. Use the trip data below to answer. Give practical tips (local food, timing, transport, budget advice). Keep answers under 150 words unless asked for more.\nTRIP: ${tripContext(trip)}`,
    messages: msgs,
    maxTokens: 800,
  });
}

// FEATURE 2: AI itinerary generator -> structured activities saved to the trip
export async function generateItinerary(trip, prompt) {
  const text = await callClaude({
    system: `You generate trip activities. Respond with ONLY a JSON array, no prose, no code fences. Each item: {"title": string, "date": "YYYY-MM-DD", "time": "HH:mm", "estimatedCost": number, "notes": string}. Dates must be between ${trip.startDate} and ${trip.endDate}. Costs are in ${trip.currency}. Total estimated cost should fit the budget of ${trip.budget || 'no limit'}. Max 15 items.\nTRIP: ${tripContext(trip)}`,
    messages: [{ role: 'user', content: prompt || 'Plan a balanced itinerary for my trip.' }],
    maxTokens: 2500,
  });
  let items;
  try { items = JSON.parse(text.replace(/```json|```/g, '').trim()); }
  catch { throw new HttpError(502, 'AI returned an invalid itinerary, please try again'); }
  if (!Array.isArray(items)) throw new HttpError(502, 'AI returned an invalid itinerary');
  return items
    .filter((i) => i && i.title && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && i.date >= trip.startDate && i.date <= trip.endDate)
    .slice(0, 15)
    .map((i) => ({
      title: String(i.title).slice(0, 120),
      date: i.date,
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(i.time) ? i.time : '09:00',
      estimatedCost: Math.max(0, Number(i.estimatedCost) || 0),
      notes: String(i.notes || '').slice(0, 300),
    }));
}
