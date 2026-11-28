import { useState } from 'react';
import { api, money } from '../api.js';

const blank = (trip) => ({ title: '', date: trip.startDate, time: '09:00', estimatedCost: '', destinationId: '' });

function CostInput({ value, placeholder, onSave }) {
  const [v, setV] = useState(value ?? '');
  return (
    <input className="cost" type="number" min="0" placeholder={placeholder} value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => String(v) !== String(value ?? '') && onSave(v)} />
  );
}

export default function Timeline({ trip, mutate }) {
  const [f, setF] = useState(blank(trip));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const destName = (id) => trip.destinations.find((d) => d._id === id)?.name;

  // group the (server-sorted) activities by day
  const days = trip.activities.reduce((m, a) => ((m[a.date] ||= []).push(a), m), {});

  const add = async (e) => {
    e.preventDefault();
    const t = await mutate(() => api.addActivity(trip._id, f));
    if (t) setF({ ...blank(trip), date: f.date });
  };

  return (
    <div className="timeline">
      <form className="activity-form" onSubmit={add}>
        <input required placeholder="Activity (e.g. Shikara ride)" value={f.title} onChange={set('title')} />
        <input required type="date" min={trip.startDate} max={trip.endDate} value={f.date} onChange={set('date')} />
        <input type="time" value={f.time} onChange={set('time')} />
        <select value={f.destinationId} onChange={set('destinationId')}>
          <option value="">No destination</option>
          {trip.destinations.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
        <input type="number" min="0" placeholder={`Est. cost (${trip.currency})`} value={f.estimatedCost} onChange={set('estimatedCost')} />
        <button className="btn primary">Add</button>
      </form>

      {Object.keys(days).length === 0 && <p className="muted">No activities yet. Add one above or let the AI plan it in the Assistant tab.</p>}

      {Object.entries(days).map(([date, acts], i) => {
        const pd = trip.budgetSummary.perDay[date];
        return (
          <div key={date} className="day">
            <div className="day-head">
              <h4>Day {Object.keys(days).indexOf(date) + 1} · {new Date(date + 'T00:00').toDateString()}</h4>
              <small>Est {money(pd?.estimated, trip.currency)} · Actual {money(pd?.actual, trip.currency)}</small>
            </div>
            <ol className="line">
              {acts.map((a) => (
                <li key={a._id}>
                  <span className="dot" />
                  <div className="act">
                    <div className="act-main">
                      <span className="time">{a.time}</span>
                      <b>{a.title}</b>
                      {destName(a.destinationId) && <span className="chip">📍 {destName(a.destinationId)}</span>}
                      <button className="link danger" onClick={() => mutate(() => api.deleteActivity(trip._id, a._id))}>✕</button>
                    </div>
                    <div className="costs">
                      <label>Estimated <CostInput value={a.estimatedCost} placeholder="0" onSave={(v) => mutate(() => api.updateActivity(trip._id, a._id, { estimatedCost: v }))} /></label>
                      <label>Actual <CostInput value={a.actualCost} placeholder="—" onSave={(v) => mutate(() => api.updateActivity(trip._id, a._id, { actualCost: v }))} /></label>
                      {a.actualCost != null && a.actualCost !== a.estimatedCost && (
                        <small className={a.actualCost > a.estimatedCost ? 'over' : 'ok'}>
                          {a.actualCost > a.estimatedCost ? '+' : '−'}{money(Math.abs(a.actualCost - a.estimatedCost), trip.currency)}
                        </small>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}
