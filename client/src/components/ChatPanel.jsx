import { useState, useRef, useEffect } from 'react';
import { api } from '../api.js';

const SUGGESTIONS = ['What should I pack?', 'Is my budget realistic?', 'Best local food to try?'];

export default function ChatPanel({ trip, onTripUpdated, onError }) {
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: 'Hi! Ask me anything about this trip, or generate a full itinerary below.' }]);
  const [input, setInput] = useState('');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef();
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    const history = msgs.slice(1);
    setMsgs((m) => [...m, { role: 'user', content: message }]); setInput(''); setBusy(true);
    try {
      const { reply } = await api.chat(trip._id, message, history);
      setMsgs((m) => [...m, { role: 'assistant', content: reply }]);
    } catch (e) { setMsgs((m) => [...m, { role: 'assistant', content: `⚠ ${e.message}` }]); }
    setBusy(false);
  };

  const generate = async () => {
    setBusy(true);
    try {
      const { added, trip: t } = await api.generateItinerary(trip._id, prompt);
      onTripUpdated(t);
      setMsgs((m) => [...m, { role: 'assistant', content: `✅ Added ${added} activities to your itinerary with estimated costs. Check the Itinerary tab and fill in actual costs as you spend.` }]);
    } catch (e) { onError(e.message); }
    setBusy(false);
  };

  return (
    <div className="chat">
      <div className="gen">
        <b>✨ AI itinerary generator</b>
        <textarea placeholder="e.g. Relaxed trip, love food and nature, keep it under budget" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <button className="btn primary" onClick={generate} disabled={busy}>{busy ? 'Working…' : 'Generate & add to timeline'}</button>
      </div>
      <div className="messages">
        {msgs.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.content}</div>)}
        {busy && <div className="msg assistant">Thinking…</div>}
        <div ref={end} />
      </div>
      <div className="chips">{SUGGESTIONS.map((s) => <button key={s} className="chip btnchip" onClick={() => send(s)}>{s}</button>)}</div>
      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input placeholder="Ask the travel assistant…" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn primary" disabled={busy}>Send</button>
      </form>
    </div>
  );
}
