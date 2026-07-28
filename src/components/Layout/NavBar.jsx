import { NavLink, useLocation } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTutorial } from '../../contexts/TutorialContext';
import { supabase } from '../../supabaseClient';

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/history', label: 'History' },
  { to: '/goals', label: 'Goals' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/friends', label: 'Friends' },
  { to: '/profile', label: 'Profile' },
];

function Dot() {
  return <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-alert" aria-label="New activity" />;
}

export default function NavBar() {
  const { profile, signOut } = useAuth();
  const { open: openTutorial } = useTutorial();
  const location = useLocation();
  const [hasFriendsActivity, setHasFriendsActivity] = useState(false);

  const checkActivity = useCallback(async () => {
    if (!profile) return;
    const lastSeen = profile.friends_tab_last_seen_at;

    const [{ count: pendingCount }, { count: cheersCount }, { count: flexesCount }] = await Promise.all([
      supabase.from('friendships').select('*', { count: 'exact', head: true }).eq('status', 'pending').eq('addressee_id', profile.id),
      supabase.from('cheers').select('*', { count: 'exact', head: true }).eq('to_user_id', profile.id).gt('created_at', lastSeen),
      supabase.from('flexes').select('*', { count: 'exact', head: true }).eq('to_user_id', profile.id).gt('created_at', lastSeen),
    ]);

    setHasFriendsActivity((pendingCount || 0) > 0 || (cheersCount || 0) > 0 || (flexesCount || 0) > 0);
  }, [profile]);

  // Re-check on mount, whenever the profile's last-seen timestamp changes
  // (i.e. right after visiting Friends), and on every route change so the
  // dot picks up new activity without needing a realtime subscription.
  useEffect(() => {
    checkActivity();
  }, [checkActivity, location.pathname]);

  return (
    <header className="border-b border-line bg-paper/95 sticky top-0 z-20 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <span className="font-display text-2xl tracking-wide text-blueprint-dark">
            STEADY<span className="text-progress-green">.</span>
          </span>
          <nav className="hidden md:flex gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `relative px-3 py-2 text-sm font-semibold rounded-sm transition-colors ${
                    isActive ? 'bg-blueprint text-paper' : 'text-ink/85 hover:text-ink hover:bg-line/50'
                  }`
                }
              >
                {l.label}
                {l.to === '/friends' && hasFriendsActivity && <Dot />}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openTutorial}
            aria-label="Show walkthrough"
            title="Show walkthrough"
            className="w-8 h-8 flex items-center justify-center rounded-full border border-line text-ink/75 font-semibold text-sm hover:border-blueprint hover:text-blueprint-dark transition-colors"
          >
            ?
          </button>
          {profile && <span className="font-mono text-xs text-ink/75 hidden sm:inline">@{profile.username}</span>}
          <button className="btn-secondary text-sm py-1.5" onClick={signOut}>
            Log out
          </button>
        </div>
      </div>
      <nav className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) =>
              `relative px-3 py-1.5 whitespace-nowrap text-sm font-semibold rounded-sm ${
                isActive ? 'bg-blueprint text-paper' : 'text-ink/85'
              }`
            }
          >
            {l.label}
            {l.to === '/friends' && hasFriendsActivity && <Dot />}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
