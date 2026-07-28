import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import CheerButton from './CheerButton';
import { lbsToDisplay } from '../../lib/weightMath';

function ProgressLine({ progress, unit }) {
  if (!progress) return <span className="text-sm text-ink/65">Private profile</span>;
  if (!progress.has_active_goal) return <span className="text-sm text-ink/65">No active goal</span>;

  if (progress.goal_type === 'maintain') {
    const within = progress.within_buffer;
    return <span className={`text-sm font-mono ${within ? 'text-progress-green' : 'text-alert'}`}>{within ? 'balanced' : 'off balance'}</span>;
  }

  const percent = progress.percent ?? 0;
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-2 bg-line rounded-full overflow-hidden max-w-[140px]">
        <div className="h-full bg-progress-green" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-xs font-mono text-ink/75">{Math.round(percent)}%</span>
      {progress.public_display === 'numbers' && progress.current_7day_average_lbs && (
        <span className="text-xs font-mono text-ink/65">{lbsToDisplay(progress.current_7day_average_lbs, unit).toFixed(1)} {unit}</span>
      )}
    </div>
  );
}

export default function FriendFeed({ friends, unit }) {
  const [progressByFriend, setProgressByFriend] = useState({});
  const [kudosByFriend, setKudosByFriend] = useState({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      friends.map((f) => supabase.rpc('get_public_progress', { target_user_id: f.id }).then(({ data }) => [f.id, data]))
    ).then((pairs) => {
      if (!cancelled) setProgressByFriend(Object.fromEntries(pairs));
    });

    Promise.all(
      friends.map((f) =>
        supabase
          .from('cheers')
          .select('*', { count: 'exact', head: true })
          .eq('to_user_id', f.id)
          .then(({ count }) => [f.id, count || 0])
      )
    ).then((pairs) => {
      if (!cancelled) setKudosByFriend(Object.fromEntries(pairs));
    });

    return () => {
      cancelled = true;
    };
  }, [friends]);

  if (friends.length === 0) {
    return <p className="text-sm text-ink/70">No friends yet — search above to add some.</p>;
  }

  return (
    <div className="space-y-2">
      {friends.map((f) => (
        <div key={f.id} className="site-card flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-2">
            <Link to={`/u/${f.username}`} className="font-semibold hover:text-blueprint-dark">
              @{f.username}
            </Link>
            <span className="text-xs font-mono text-ink/65">
              👏 {(kudosByFriend[f.id] ?? 0).toLocaleString()}
            </span>
          </div>
          <ProgressLine progress={progressByFriend[f.id]} unit={unit} />
          <CheerButton toUserId={f.id} />
        </div>
      ))}
    </div>
  );
}
