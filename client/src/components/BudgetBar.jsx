import { useState } from 'react';
import { money } from '../api.js';

// Pure presentation: every number comes from trip.budgetSummary (computed on the server)
export default function BudgetBar({ trip, onBudgetChange }) {
  const s = trip.budgetSummary;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(trip.budget);
  const c = trip.currency;
  return (
    <div className="budget">
      <div className="budget-head">
        <strong>Trip Budget</strong>
        {editing ? (
          <span>
            <input type="number" min="0" value={val} onChange={(e) => setVal(e.target.value)} />
            <button className="btn small" onClick={() => { onBudgetChange(val); setEditing(false); }}>Save</button>
          </span>
        ) : (
          <span>{money(s.budget, c)} <button className="link" onClick={() => { setVal(trip.budget); setEditing(true); }}>edit</button></span>
        )}
      </div>
      <div className="bar" role="progressbar" aria-valuenow={s.percentUsed} aria-valuemin={0} aria-valuemax={100}>
        <div className={`fill ${s.status}`} style={{ width: `${s.barPercent}%` }} />
      </div>
      <div className="budget-stats">
        <span>Estimated: <b>{money(s.estimated, c)}</b></span>
        <span>Actual: <b>{money(s.actual, c)}</b></span>
        <span>{s.percentUsed}% used</span>
        <span className={s.status}>{s.remaining >= 0 ? `${money(s.remaining, c)} left` : `${money(-s.remaining, c)} over budget`}</span>
      </div>
    </div>
  );
}
