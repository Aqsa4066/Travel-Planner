const BASE = '/api';

async function req(path, { method = 'GET', body, form } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: form || (body ? JSON.stringify(body) : undefined),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  listTrips: () => req('/trips'),
  createTrip: (b) => req('/trips', { method: 'POST', body: b }),
  getTrip: (id) => req(`/trips/${id}`),
  updateTrip: (id, b) => req(`/trips/${id}`, { method: 'PUT', body: b }),
  deleteTrip: (id) => req(`/trips/${id}`, { method: 'DELETE' }),

  searchPlaces: (q) => req(`/places/search?q=${encodeURIComponent(q)}`),
  addDestination: (id, b) => req(`/trips/${id}/destinations`, { method: 'POST', body: b }),
  updateDestination: (id, d, b) => req(`/trips/${id}/destinations/${d}`, { method: 'PATCH', body: b }),
  deleteDestination: (id, d) => req(`/trips/${id}/destinations/${d}`, { method: 'DELETE' }),

  addActivity: (id, b) => req(`/trips/${id}/activities`, { method: 'POST', body: b }),
  updateActivity: (id, a, b) => req(`/trips/${id}/activities/${a}`, { method: 'PATCH', body: b }),
  deleteActivity: (id, a) => req(`/trips/${id}/activities/${a}`, { method: 'DELETE' }),

  uploadDocument: (id, file) => { const f = new FormData(); f.append('file', file); return req(`/trips/${id}/documents`, { method: 'POST', form: f }); },
  deleteDocument: (id, d) => req(`/trips/${id}/documents/${d}`, { method: 'DELETE' }),
  documentUrl: (id, d) => `${BASE}/trips/${id}/documents/${d}/download`,

  chat: (id, message, history) => req(`/trips/${id}/ai/chat`, { method: 'POST', body: { message, history } }),
  generateItinerary: (id, prompt) => req(`/trips/${id}/ai/generate-itinerary`, { method: 'POST', body: { prompt } }),
};

export const money = (n, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n || 0);
