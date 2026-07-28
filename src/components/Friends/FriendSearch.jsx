import { useState } from 'react';
import { supabase } from '../../supabaseClient';

export default function FriendSearch({ onRequestSent }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [sentTo, setSentTo] = useState(new Set());
  const [busy, setBusy] = useState(false);

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    const { data } = await supabase.rpc('search_profiles', { p_query: query.trim() });
    setResults(data || []);
    setBusy(false);
  };

  const sendRequest = async (targetId) => {
    const { error } = await supabase.from('friendships').insert({ requester_id: (await supabase.auth.getUser()).data.user.id, addressee_id: targetId });
    if (!error) {
      setSentTo((s) => new Set(s).add(targetId));
      onRequestSent?.();
    }
  };

  return (
    <div className="site-card space-y-3">
      <p className="eyebrow">Find friends</p>
      <form onSubmit={search} className="flex gap-2">
        <input className="input-field" placeholder="Search by username" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn-secondary" disabled={busy}>
          Search
        </button>
      </form>
      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r) => (
            <div key={r.id} className="flex items-center justify-between">
              <span>@{r.username}</span>
              <button
                className="btn-primary py-1 px-3 text-sm"
                disabled={sentTo.has(r.id)}
                onClick={() => sendRequest(r.id)}
              >
                {sentTo.has(r.id) ? 'Requested' : 'Add friend'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
