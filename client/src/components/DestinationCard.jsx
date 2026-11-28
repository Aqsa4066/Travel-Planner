import { useState, useEffect } from 'react';

export default function DestinationCard({ dest, active, onSelect, onSaveNotes, onDelete }) {
  const [notes, setNotes] = useState(dest.notes || '');
  useEffect(() => setNotes(dest.notes || ''), [dest.notes]);
  return (
    <div className={active ? 'card active' : 'card'} onClick={onSelect}>
      <div className="card-head">
        <b>{dest.name}</b>
        <button className="link danger" onClick={(e) => { e.stopPropagation(); onDelete(); }}>remove</button>
      </div>
      <small>{dest.address}</small>
      <div className="rating">{dest.rating ? `⭐ ${dest.rating} (${dest.ratingCount} reviews)` : 'No rating'}</div>
      <textarea placeholder="Your notes…" value={notes} onClick={(e) => e.stopPropagation()}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => notes !== (dest.notes || '') && onSaveNotes(notes)} />
    </div>
  );
}
