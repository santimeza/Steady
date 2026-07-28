import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import FriendSearch from '../components/Friends/FriendSearch';
import FriendFeed from '../components/Friends/FriendFeed';
import { checkSocialAchievements } from '../lib/achievements';
import { formatWeight } from '../lib/weightMath';

function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function flexGoalLine(f) {
  if (!f.goal_type) return 'No active goal';
  if (f.goal_type === 'maintain') return `Maintain goal — ${f.goal_within_buffer ? 'balanced' : 'off balance'}`;
  const label = f.goal_type === 'lose' ? 'Lose' : 'Gain';
  return f.goal_percent !== null ? `${label} goal — ${Math.round(f.goal_percent)}%` : `${label} goal`;
}

export default function Friends() {
  const { profile, refreshProfile } = useAuth();
  const [friendships, setFriendships] = useState([]);
  const [profilesById, setProfilesById] = useState({});
  const [kudosTotal, setKudosTotal] = useState(0);
  const [flexes, setFlexes] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const [{ data: rows }, { count: kudos }, { data: flexRows }] = await Promise.all([
      supabase.from('friendships').select('*').or(`requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`),
      supabase.from('cheers').select('*', { count: 'exact', head: true }).eq('to_user_id', profile.id),
      supabase
        .from('flexes')
        .select('*')
        .eq('to_user_id', profile.id)
        .eq('dismissed_by_recipient', false)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const friendshipOtherIds = (rows || []).map((r) => (r.requester_id === profile.id ? r.addressee_id : r.requester_id));
    const flexSenderIds = (flexRows || []).map((f) => f.from_user_id);
    const otherIds = [...new Set([...friendshipOtherIds, ...flexSenderIds])];

    let byId = {};
    if (otherIds.length > 0) {
      const { data: others } = await supabase.from('profiles').select('id, username').in('id', otherIds);
      byId = Object.fromEntries((others || []).map((p) => [p.id, p]));
    }

    setFriendships(rows || []);
    setProfilesById(byId);
    setKudosTotal(kudos || 0);
    setFlexes(flexRows || []);
    setLoading(false);

    // Mark the tab as seen now that its contents have loaded, so the nav
    // notification dot clears for anything up through this visit.
    await supabase.from('profiles').update({ friends_tab_last_seen_at: new Date().toISOString() }).eq('id', profile.id);
    refreshProfile();
  }, [profile, refreshProfile]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const incoming = friendships.filter((f) => f.status === 'pending' && f.addressee_id === profile?.id);
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requester_id === profile?.id);
  const accepted = friendships.filter((f) => f.status === 'accepted');
  const acceptedFriends = accepted
    .map((f) => profilesById[f.requester_id === profile?.id ? f.addressee_id : f.requester_id])
    .filter(Boolean);

  const respond = async (friendshipId, status) => {
    await supabase.from('friendships').update({ status, responded_at: new Date().toISOString() }).eq('id', friendshipId);
    await load();
    if (status === 'accepted') {
      const { count: cheersSent } = await supabase.from('cheers').select('*', { count: 'exact', head: true }).eq('from_user_id', profile.id);
      const { count: cheersReceived } = await supabase.from('cheers').select('*', { count: 'exact', head: true }).eq('to_user_id', profile.id);
      await checkSocialAchievements({ friendCount: acceptedFriends.length + 1, cheersSentCount: cheersSent || 0, cheersReceivedCount: cheersReceived || 0 });
    }
  };

  const dismissFlex = async (flexId) => {
    setFlexes((f) => f.filter((x) => x.id !== flexId)); // optimistic
    await supabase.rpc('dismiss_flex', { p_flex_id: flexId });
  };

  if (loading || !profile) return <p className="eyebrow px-4 py-8">Loading…</p>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-blueprint-dark">Friends</h1>
        <div className="site-card accent-card-gold py-2 px-4 flex items-center gap-2">
          <span className="text-lg">👏</span>
          <span className="font-mono text-lg text-blueprint-dark">{kudosTotal.toLocaleString()}</span>
          <span className="text-xs text-ink/70 uppercase tracking-wide">kudos</span>
        </div>
      </div>

      <FriendSearch onRequestSent={load} />

      {incoming.length > 0 && (
        <div className="site-card space-y-2">
          <p className="eyebrow">Friend requests</p>
          {incoming.map((f) => (
            <div key={f.id} className="flex items-center justify-between">
              <span>@{profilesById[f.requester_id]?.username || '…'}</span>
              <div className="flex gap-2">
                <button className="btn-primary py-1 px-3 text-sm" onClick={() => respond(f.id, 'accepted')}>
                  Accept
                </button>
                <button className="btn-secondary py-1 px-3 text-sm" onClick={() => respond(f.id, 'declined')}>
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="site-card space-y-1">
          <p className="eyebrow">Sent requests</p>
          {outgoing.map((f) => (
            <p key={f.id} className="text-sm text-ink/75">
              @{profilesById[f.addressee_id]?.username || '…'} — pending
            </p>
          ))}
        </div>
      )}

      {flexes.length > 0 && (
        <div className="site-card space-y-3">
          <p className="eyebrow">Flexes received</p>
          {flexes.map((f) => (
            <div key={f.id} className="flex items-start justify-between gap-3 border-b border-line/70 last:border-0 pb-3 last:pb-0">
              <div className="space-y-0.5">
                <p className="text-sm">
                  <span className="font-semibold">@{profilesById[f.from_user_id]?.username || '…'}</span>{' '}
                  <span className="text-ink/75">flexed</span>{' '}
                  <span className="text-xs text-ink/65 font-mono">— {timeAgo(f.created_at)}</span>
                </p>
                <p className="text-xs font-mono text-ink/75">
                  {formatWeight(f.weight_lbs, profile.unit_preference)} · 7-day avg{' '}
                  {f.seven_day_avg_lbs ? formatWeight(f.seven_day_avg_lbs, profile.unit_preference) : '—'} · {flexGoalLine(f)}
                </p>
              </div>
              <button
                onClick={() => dismissFlex(f.id)}
                aria-label="Dismiss this flex"
                title="Dismiss"
                className="text-ink/65 hover:text-alert text-sm font-bold px-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div>
        <p className="eyebrow mb-3">Friend feed</p>
        <FriendFeed friends={acceptedFriends} unit={profile.unit_preference} />
      </div>
    </div>
  );
}
