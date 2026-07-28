import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import AchievementGrid from '../components/Achievements/AchievementGrid';

export default function Achievements() {
  const { profile } = useAuth();
  const [definitions, setDefinitions] = useState([]);
  const [unlocked, setUnlocked] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    Promise.all([
      supabase.from('achievement_definitions').select('*'),
      supabase.from('user_achievements').select('*').eq('user_id', profile.id),
    ]).then(([{ data: defs }, { data: unlockedRows }]) => {
      setDefinitions(defs || []);
      setUnlocked(unlockedRows || []);
      setLoading(false);
    });
  }, [profile]);

  if (loading || !profile) return <p className="eyebrow px-4 py-8">Loading…</p>;

  const unlockedByKey = new Map(unlocked.map((u) => [u.achievement_key, u]));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-2">
      <h1 className="font-display text-3xl text-blueprint-dark">Achievements</h1>
      <p className="text-sm text-ink/75 mb-6">
        {unlocked.length} of {definitions.length} unlocked
      </p>
      <AchievementGrid definitions={definitions} unlockedByKey={unlockedByKey} />
    </div>
  );
}
