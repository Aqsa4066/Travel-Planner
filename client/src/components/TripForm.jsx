import { useState } from 'react';

export default function TripForm({ onSubmit, onCancel }) {
  const [f, setF] = useState({ name: '', startDate: '', endDate: '', budget: '', currency: 'INR' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="modal-bg">
      <form className="modal" onSubmit={(e) => { e.preventDefault(); onSubmit(f); }}>
        <h3>New trip</h3>
        <input required placeholder="Trip name (e.g. Ladakh Road Trip)" value={f.name} onChange={set('name')} />
        <div className="row">
          <label>Start<input required type="date" value={f.startDate} onChange={set('startDate')} /></label>
          <label>End<input required type="date" min={f.startDate} value={f.endDate} onChange={set('endDate')} /></label>
        </div>
        <div className="row">
          <label>Total budget<input type="number" min="0" placeholder="50000" value={f.budget} onChange={set('budget')} /></label>
          <label>Currency<select value={f.currency} onChange={set('currency')}>
            {['INR', 'USD', 'EUR', 'GBP', 'AED'].map((c) => <option key={c}>{c}</option>)}
          </select></label>
        </div>
        <div className="row end">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary">Create</button>
        </div>
      </form>
    </div>
  );
}
