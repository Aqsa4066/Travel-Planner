import { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import BudgetBar from './components/BudgetBar.jsx';
import MapView from './components/MapView.jsx';
import PlaceSearch from './components/PlaceSearch.jsx';
import DestinationCard from './components/DestinationCard.jsx';
import Timeline from './components/Timeline.jsx';
import Documents from './components/Documents.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import TripForm from './components/TripForm.jsx';

export default function App() {
  const [trips, setTrips] = useState([]);
  const [trip, setTrip] = useState(null);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('itinerary');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const refreshList = useCallback(() => api.listTrips().then(setTrips).catch((e) => setError(e.message)), []);
  useEffect(() => { refreshList(); }, [refreshList]);

  // Run an API call that returns the updated trip, then store it
  const mutate = async (fn) => {
    setError('');
    try { const t = await fn(); setTrip(t); refreshList(); return t; }
    catch (e) { setError(e.message); }
  };
  const openTrip = (id) => id ? api.getTrip(id).then((t) => { setTrip(t); setSelected(null); }).catch((e) => setError(e.message)) : setTrip(null);

  const createTrip = async (data) => {
    try { const t = await api.createTrip(data); setTrip(t); setShowForm(false); refreshList(); }
    catch (e) { setError(e.message); }
  };
  const removeTrip = async () => {
    if (!confirm('Delete this trip?')) return;
    await api.deleteTrip(trip._id); setTrip(null); refreshList();
  };

  return (
    <div className="app">
      <header className="topbar">
        <h1>🧭 Travel Planner</h1>
        <div className="trip-picker">
          <select value={trip?._id || ''} onChange={(e) => openTrip(e.target.value)}>
            <option value="">Select a trip…</option>
            {trips.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.startDate})</option>)}
          </select>
          <button className="btn" onClick={() => setShowForm(true)}>+ New trip</button>
          {trip && <button className="btn danger" onClick={removeTrip}>Delete</button>}
        </div>
      </header>

      {error && <div className="error" onClick={() => setError('')}>⚠ {error}</div>}
      {showForm && <TripForm onSubmit={createTrip} onCancel={() => setShowForm(false)} />}

      {!trip ? (
        <div className="empty">Create or select a trip to start planning.</div>
      ) : (
        <>
          <BudgetBar trip={trip} onBudgetChange={(budget) => mutate(() => api.updateTrip(trip._id, { budget }))} />
          <div className="layout">
            <section className="left">
              <PlaceSearch trip={trip} onAdd={(p) => mutate(() => api.addDestination(trip._id, p))} onFocusPlace={setSelected} />
              <MapView destinations={trip.destinations} selected={selected} onSelect={setSelected} />
              <h3>Destinations</h3>
              <div className="cards">
                {trip.destinations.length === 0 && <p className="muted">Search for a place above to pin it on the map.</p>}
                {trip.destinations.map((d) => (
                  <DestinationCard key={d._id} dest={d} active={selected === d._id}
                    onSelect={() => setSelected(d._id)}
                    onSaveNotes={(notes) => mutate(() => api.updateDestination(trip._id, d._id, { notes }))}
                    onDelete={() => mutate(() => api.deleteDestination(trip._id, d._id))} />
                ))}
              </div>
            </section>
            <section className="right">
              <nav className="tabs">
                {[['itinerary', '📅 Itinerary'], ['docs', '📎 Documents'], ['chat', '🤖 Assistant']].map(([k, l]) => (
                  <button key={k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>{l}</button>
                ))}
              </nav>
              {tab === 'itinerary' && <Timeline trip={trip} mutate={mutate} />}
              {tab === 'docs' && <Documents trip={trip} mutate={mutate} />}
              {tab === 'chat' && <ChatPanel trip={trip} onTripUpdated={setTrip} onError={setError} />}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
