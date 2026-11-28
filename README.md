# Travel Planner

Interactive trip planner: Google Maps pins, chronological itinerary timeline, destination cards with notes,
travel-document storage, **Budget vs. Actual** tracker, and two chatbot features.

**Stack:** React (Vite) · Node/Express · MongoDB (Mongoose) · Google Maps JS + Places API (New) · Anthropic API

## Features
- **Interactive map** – pins for every destination, click to focus / info window
- **Itinerary timeline** – vertical, grouped by day, sorted by date + time
- **Destination cards** – address, Google rating, editable notes
- **Travel documents** – upload / download / delete (PDF, images, TXT)
- **Budget vs. Actual** – estimated + actual cost per activity; the server computes totals, % used, remaining, variance, per-day breakdown; progress bar at top turns green → amber (≥80%) → red (over budget)
- **Extra feature 1 – Context-aware travel assistant chatbot**: knows your trip (destinations, dates, budget, activities) and answers packing/food/budget questions
- **Extra feature 2 – AI itinerary generator**: describe your preferences and the chatbot creates structured activities (with estimated costs inside your budget) that are saved straight to the timeline

## Architecture
```
server/src
  config/      db connection
  models/      Trip (nested destinations[], activities[], documents[])
  routes/      trips.js, places.js
  services/    budget.js (all calculations), validate.js, places.js (Google), ai.js (chatbot)
  middleware/  error handling
client/src
  components/  presentation only (BudgetBar, MapView, Timeline, ...)
  api.js       fetch wrapper
```
All business logic (validation, budget math, sorting, AI calls, API keys) is server-side.

## Run locally
```bash
# 1. backend
cd server && cp .env.example .env   # fill in keys
npm install && npm run dev          # http://localhost:5000

# 2. frontend
cd client && cp .env.example .env   # add Maps JS key
npm install && npm run dev          # http://localhost:5173
```
Needs MongoDB running locally (or an Atlas URI in `MONGODB_URI`).

## API
| Method | Route | Purpose |
|---|---|---|
| GET/POST | /api/trips | list / create |
| GET/PUT/DELETE | /api/trips/:id | read / update (budget, dates) / delete |
| POST/PATCH/DELETE | /api/trips/:id/destinations[/:destId] | destinations + notes |
| POST/PATCH/DELETE | /api/trips/:id/activities[/:actId] | activities (estimated / actual cost) |
| POST/DELETE, GET download | /api/trips/:id/documents[/:docId] | travel documents |
| GET | /api/places/search?q= | Google Places text search |
| POST | /api/trips/:id/ai/chat | travel assistant |
| POST | /api/trips/:id/ai/generate-itinerary | AI itinerary generator |

## Maps provider
- With `VITE_GOOGLE_MAPS_API_KEY` / `GOOGLE_PLACES_API_KEY` set → Google Maps + Places API (ratings included).
- With them blank → free OpenStreetMap (Leaflet map + Nominatim search), no ratings.
