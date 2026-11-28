import { HttpError } from '../middleware/errors.js';

const FIELDS = 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount';

// Google Places API (New) – used only if GOOGLE_PLACES_API_KEY is set
async function googleSearch(query, key) {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
    body: JSON.stringify({ textQuery: query, maxResultCount: 8 }),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, data?.error?.message || 'Google Places request failed');
  return (data.places || []).map((p) => ({
    placeId: p.id,
    name: p.displayName?.text,
    address: p.formattedAddress,
    lat: p.location?.latitude,
    lng: p.location?.longitude,
    rating: p.rating ?? null,
    ratingCount: p.userRatingCount ?? 0,
  }));
}

// OpenStreetMap Nominatim – free, no key (requires a User-Agent; max ~1 req/sec)
async function osmSearch(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'travel-planner-app/1.0', 'Accept-Language': 'en' } });
  if (!res.ok) throw new HttpError(502, 'OpenStreetMap search failed');
  const data = await res.json();
  return data.map((p) => ({
    placeId: `osm-${p.osm_type}-${p.osm_id}`,
    name: p.name || p.display_name.split(',')[0],
    address: p.display_name,
    lat: Number(p.lat),
    lng: Number(p.lon),
    rating: null, // OSM has no ratings
    ratingCount: 0,
  }));
}

export async function searchPlaces(query) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  return key ? googleSearch(query, key) : osmSearch(query);
}
