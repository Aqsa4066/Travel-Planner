import { useState } from 'react';
import { api } from '../api.js';

export default function PlaceSearch({ trip, onAdd }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const search = async (e) => {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setLoading(true); setMsg('');
    try {
      const r = await api.searchPlaces(q.trim());
      setResults(r); if (!r.length) setMsg('No places found.');
    } catch (err) { setMsg(err.message); setResults([]); }
    setLoading(false);
  };
  const added = (p) => trip.destinations.some((d) => d.placeId === p.placeId);

  return (
    <div className="search">
      <form onSubmit={search}>
        <input placeholder="Search places (e.g. Dal Lake Srinagar)" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" disabled={loading}>{loading ? '…' : 'Search'}</button>
      </form>
      {msg && <p className="muted">{msg}</p>}
      {results.length > 0 && (
        <ul className="results">
          {results.map((p) => (
            <li key={p.placeId}>
              <div><b>{p.name}</b><br /><small>{p.address}</small>{p.rating && <small> · ⭐ {p.rating} ({p.ratingCount})</small>}</div>
              <button className="btn small" disabled={added(p)} onClick={() => onAdd(p)}>{added(p) ? 'Added' : '+ Add'}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
