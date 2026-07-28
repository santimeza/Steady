import { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { goalPercent, withinMaintainBuffer, formatWeight } from '../../lib/weightMath';

export default function FlexModal({ onClose, latestEntry, currentAverageLbs, goal, unit }) {
  const [friends, setFriends] = useState([]);
  const [alreadyFlexedIds, setAlreadyFlexedIds] = useState(new Set());
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const selfId = userData.user.id;

      const { data: rows } = await supabase
        .from('friendships')
        .select('*')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${selfId},addressee_id.eq.${selfId}`);

      const otherIds = [...new Set((rows || []).map((r) => (r.requester_id === selfId ? r.addressee_id : r.requester_id)))];

      let profiles = [];
      let flexedSet = new Set();
      if (otherIds.length > 0) {
        const [{ data: profileRows }, { data: existingFlexes }] = await Promise.all([
          supabase.from('profiles').select('id, username').in('id', otherIds),
          latestEntry
            ? supabase.from('flexes').select('to_user_id').eq('from_user_id', selfId).eq('entry_id', latestEntry.id)
            : Promise.resolve({ data: [] }),
        ]);
        profiles = profileRows || [];
        flexedSet = new Set((existingFlexes || []).map((f) => f.to_user_id));
      }

      if (!cancelled) {
        setFriends(profiles);
        setAlreadyFlexedIds(flexedSet);
        setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [latestEntry]);

  const toggle = (id) => {
    if (alreadyFlexedIds.has(id)) return;
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const send = async () => {
    if (selected.size === 0 || !latestEntry) return;
    setSending(true);
    setError(null);

    const { data: userData } = await supabase.auth.getUser();
    const isMaintain = goal?.goal_type === 'maintain';
    const percent = goal && !isMaintain ? goalPercent(goal, currentAverageLbs) : null;
    const within = goal && isMaintain ? withinMaintainBuffer(goal, currentAverageLbs) : null;

    const rows = [...selected].map((toUserId) => ({
      from_user_id: userData.user.id,
      to_user_id: toUserId,
      entry_id: latestEntry.id,
      weight_lbs: latestEntry.weight_lbs,
      seven_day_avg_lbs: currentAverageLbs,
      goal_type: goal?.goal_type ?? null,
      goal_percent: percent,
      goal_within_buffer: within,
    }));

    const { error: insertError } = await supabase.from('flexes').insert(rows);
    setSending(false);
    if (insertError) {
      setError('Something went wrong sending that — try again.');
      return;
    }
    setSent(true);
  };

  const goalSummary = () => {
    if (!goal) return 'No active goal';
    if (goal.goal_type === 'maintain') {
      const within = withinMaintainBuffer(goal, currentAverageLbs);
      return `Maintain goal — ${within ? 'balanced' : 'off balance'}`;
    }
    const percent = Math.round(goalPercent(goal, currentAverageLbs));
    return `${goal.goal_type === 'lose' ? 'Lose' : 'Gain'} goal — ${percent}%`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="site-card w-full max-w-sm space-y-4 bg-paper" onClick={(e) => e.stopPropagation()}>
        <div>
          <p className="eyebrow">Flex</p>
          <h2 className="font-display text-2xl text-blueprint-dark">Show off today's weigh-in</h2>
        </div>

        {latestEntry && (
          <div className="rounded-sm border border-line px-3 py-2 space-y-1 bg-line/20">
            <p className="text-xs text-ink/70">Friends who accept will see exactly this:</p>
            <p className="text-sm font-mono">Last logged: {formatWeight(latestEntry.weight_lbs, unit)}</p>
            <p className="text-sm font-mono">7-day average: {currentAverageLbs !== null ? formatWeight(currentAverageLbs, unit) : '—'}</p>
            <p className="text-sm font-mono">{goalSummary()}</p>
          </div>
        )}

        {error && <p className="text-alert text-sm">{error}</p>}

        {sent ? (
          <p className="text-sm text-progress-green font-semibold text-center py-2">Flex sent ✓</p>
        ) : loading ? (
          <p className="text-sm text-ink/70">Loading friends…</p>
        ) : friends.length === 0 ? (
          <p className="text-sm text-ink/70">Add some friends first — then you'll be able to flex to them here.</p>
        ) : (
          <div className="max-h-56 overflow-y-auto space-y-1">
            {friends.map((f) => {
              const isFlexed = alreadyFlexedIds.has(f.id);
              return (
                <label
                  key={f.id}
                  className={`flex items-center gap-2 py-1.5 px-2 rounded-sm ${
                    isFlexed ? 'opacity-40 cursor-not-allowed' : 'hover:bg-line/40 cursor-pointer'
                  }`}
                >
                  <input type="checkbox" checked={selected.has(f.id)} disabled={isFlexed} onChange={() => toggle(f.id)} />
                  <span className="text-sm font-semibold">@{f.username}</span>
                  {isFlexed && <span className="text-xs text-ink/65 ml-auto">already flexed this weigh-in</span>}
                </label>
              );
            })}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button className="btn-secondary text-sm py-1.5 px-4" onClick={onClose}>
            {sent ? 'Close' : 'Cancel'}
          </button>
          {!sent && friends.length > 0 && (
            <button className="btn-primary text-sm py-1.5 px-4" onClick={send} disabled={sending || selected.size === 0}>
              {sending ? 'Sending…' : 'Send flex'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
