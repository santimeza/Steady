import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import CheerButton from '../components/Friends/CheerButton';
import MiningCrew from '../components/StickFigures/MiningCrew';
import ConstructionCrew from '../components/StickFigures/ConstructionCrew';
import TightropeWalker from '../components/StickFigures/TightropeWalker';
import Badge from '../components/StickFigures/Badge';
import BadgeDetailModal from '../components/Achievements/BadgeDetailModal';
import { lbsToDisplay } from '../lib/weightMath';

export default function PublicProfile() {
  const { username } = useParams();
  const { profile: viewerProfile, user } = useAuth();
  const [targetProfile, setTargetProfile] = useState(null);
  const [progress, setProgress] = useState(undefined); // undefined = loading, null = not visible
  const [achievements, setAchievements] = useState([]);
  const [definitions, setDefinitions] = useState([]);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [isFriend, setIsFriend] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setNotFound(false);

      // profiles select RLS allows: public rows, your own row, or an
      // accepted/pending friend's row — private strangers won't resolve here.
      const { data: found } = await supabase.from('profiles').select('*').ilike('username', username).maybeSingle();

      if (cancelled) return;

      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setTargetProfile(found);

      const { data: prog } = await supabase.rpc('get_public_progress', { target_user_id: found.id });
      if (cancelled) return;
      setProgress(prog);

      const [{ data: unlockedRows }, { data: defs }] = await Promise.all([
        supabase.from('user_achievements').select('*').eq('user_id', found.id),
        supabase.from('achievement_definitions').select('*'),
      ]);
      if (cancelled) return;
      setAchievements(unlockedRows || []);
      setDefinitions(defs || []);

      if (user && found.id !== user.id) {
        const { data: friendship } = await supabase
          .from('friendships')
          .select('*')
          .eq('status', 'accepted')
          .or(`and(requester_id.eq.${user.id},addressee_id.eq.${found.id}),and(requester_id.eq.${found.id},addressee_id.eq.${user.id})`)
          .maybeSingle();
        if (!cancelled) setIsFriend(!!friendship);
      }

      setLoading(false);
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [username, user]);

  if (loading) return <p className="eyebrow px-4 py-8">Loading…</p>;

  if (notFound) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-ink/75">No user found with that username.</p>
        <Link to="/friends" className="btn-secondary inline-flex mt-4">
          Back to Friends
        </Link>
      </div>
    );
  }

  const isSelf = user?.id === targetProfile.id;
  const viewerUnit = viewerProfile?.unit_preference || 'lbs';
  const definitionsByKey = new Map(definitions.map((d) => [d.key, d]));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-blueprint-dark">@{targetProfile.username}</h1>
          <p className="text-xs text-ink/70 font-mono uppercase">{targetProfile.visibility}</p>
        </div>
        {!isSelf && isFriend && <CheerButton toUserId={targetProfile.id} />}
      </div>

      {progress === null && !isSelf ? (
        <div className="site-card text-center text-ink/75">This profile is private.</div>
      ) : progress && !progress.has_active_goal ? (
        <div className="site-card text-center text-ink/75">No active goal right now.</div>
      ) : progress ? (
        <div className="site-card space-y-3">
          <p className="eyebrow capitalize">{progress.goal_type} goal</p>
          {progress.goal_type === 'maintain' ? (
            <TightropeWalker withinBuffer={!!progress.within_buffer} daysBalanced={progress.days_balanced} />
          ) : progress.goal_type === 'lose' ? (
            <MiningCrew percent={progress.percent ?? 0} />
          ) : (
            <ConstructionCrew percent={progress.percent ?? 0} />
          )}
          {progress.public_display === 'numbers' && progress.current_7day_average_lbs && (
            <p className="text-sm text-ink/75 font-mono">
              Currently averaging {lbsToDisplay(progress.current_7day_average_lbs, viewerUnit).toFixed(1)} {viewerUnit}
            </p>
          )}
        </div>
      ) : null}

      {(progress || isSelf) && achievements.length > 0 && (
        <div>
          <p className="eyebrow mb-3">Achievements</p>
          <div className="flex flex-wrap gap-3">
            {achievements.map((a) => (
              <button
                key={a.achievement_key}
                onClick={() => setSelectedBadge(a)}
                className="hover:opacity-80 transition-opacity cursor-pointer"
                aria-label={`View ${a.achievement_key.replace(/_/g, ' ')} details`}
              >
                <Badge achievementKey={a.achievement_key} size={56} />
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedBadge && (
        <BadgeDetailModal
          achievementKey={selectedBadge.achievement_key}
          name={definitionsByKey.get(selectedBadge.achievement_key)?.name || selectedBadge.achievement_key}
          description={definitionsByKey.get(selectedBadge.achievement_key)?.description || ''}
          unlocked
          count={selectedBadge.count}
          onClose={() => setSelectedBadge(null)}
        />
      )}
    </div>
  );
}
