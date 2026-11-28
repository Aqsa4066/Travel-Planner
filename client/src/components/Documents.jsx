import { useRef, useState } from 'react';
import { api } from '../api.js';

const size = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

export default function Documents({ trip, mutate }) {
  const input = useRef();
  const [busy, setBusy] = useState(false);
  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    await mutate(() => api.uploadDocument(trip._id, file));
    setBusy(false); input.current.value = '';
  };
  return (
    <div className="docs">
      <p className="muted">Store tickets, bookings and IDs (PDF, PNG, JPG, WEBP, TXT · max 5 MB).</p>
      <input ref={input} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" onChange={upload} disabled={busy} />
      <ul className="doc-list">
        {trip.documents.length === 0 && <li className="muted">No documents uploaded.</li>}
        {trip.documents.map((d) => (
          <li key={d._id}>
            <a href={api.documentUrl(trip._id, d._id)}>📄 {d.originalName}</a>
            <small>{size(d.size)}</small>
            <button className="link danger" onClick={() => mutate(() => api.deleteDocument(trip._id, d._id))}>delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
