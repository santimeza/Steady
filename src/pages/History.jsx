import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { displayToLbs, lbsToDisplay } from '../lib/weightMath';

export default function History() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase
      .from('entries')
      .select('*')
      .eq('user_id', profile.id)
      .order('local_date', { ascending: false })
      .order('logged_at', { ascending: false });
    setEntries(data || []);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (entry) => {
    setEditingId(entry.id);
    setEditValue(lbsToDisplay(entry.weight_lbs, profile.unit_preference).toFixed(1));
  };

  const saveEdit = async (entry) => {
    const weightLbs = displayToLbs(editValue, profile.unit_preference);
    if (!weightLbs || weightLbs <= 0) return;
    await supabase.from('entries').update({ weight_lbs: weightLbs }).eq('id', entry.id);
    setEditingId(null);
    load();
  };

  const remove = async (entry) => {
    if (!confirm('Delete this entry? This can\'t be undone.')) return;
    await supabase.from('entries').delete().eq('id', entry.id);
    load();
  };

  if (loading || !profile) return <p className="eyebrow px-4 py-8">Loading…</p>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-blueprint-dark mb-1">History</h1>
      <p className="text-sm text-ink/75 mb-6">
        Edit or delete any past entry — it's on the honor system, so nothing's locked.
      </p>

      {entries.length === 0 && <p className="text-ink/75">No entries yet — log your first weigh-in from the Dashboard.</p>}

      <div className="space-y-2">
        {entries.map((entry) => (
          <div key={entry.id} className="site-card flex items-center justify-between py-3">
            <div>
              <p className="font-semibold">{entry.local_date}</p>
              <p className="text-xs text-ink/70 font-mono">
                {new Date(entry.logged_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </p>
            </div>

            {editingId === entry.id ? (
              <div className="flex items-center gap-2">
                <input
                  className="input-field w-24 font-mono"
                  type="number"
                  step="0.1"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  autoFocus
                />
                <button className="btn-primary py-1.5 px-3 text-sm" onClick={() => saveEdit(entry)}>
                  Save
                </button>
                <button className="btn-secondary py-1.5 px-3 text-sm" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <span className="font-mono text-lg">
                  {lbsToDisplay(entry.weight_lbs, profile.unit_preference).toFixed(1)} {profile.unit_preference}
                </span>
                <button className="text-sm text-blueprint-dark font-semibold" onClick={() => startEdit(entry)}>
                  Edit
                </button>
                <button className="text-sm text-alert font-semibold" onClick={() => remove(entry)}>
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
