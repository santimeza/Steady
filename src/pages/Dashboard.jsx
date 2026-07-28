import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import EntryForm from '../components/Dashboard/EntryForm';
import GoalProgressCard from '../components/Dashboard/GoalProgressCard';
import FlexModal from '../components/Dashboard/FlexModal';
import { todayInTz } from '../lib/dates';
import { dailyWeightsFromEntries, sevenDayAverage, displayToLbs, formatWeight } from '../lib/weightMath';
import { checkConsistencyAchievements, checkMilestoneMover } from '../lib/achievements';

export default function Dashboard() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState([]);
  const [goal, setGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [flexOpen, setFlexOpen] = useState(false);

  const loadAll = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const [{ data: entryRows }, { data: goalRows }] = await Promise.all([
      supabase.from('entries').select('*').eq('user_id', profile.id).order('local_date', { ascending: true }),
      supabase.from('goals').select('*').eq('user_id', profile.id).eq('status', 'active').limit(1),
    ]);
    setEntries(entryRows || []);
    setGoal(goalRows?.[0] || null);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Opportunistically evaluate the active goal (maintain success/failure,
  // lose/gain completion) once per dashboard visit, since there's no cron.
  useEffect(() => {
    if (!profile) return;
    supabase.rpc('evaluate_active_goal').then(({ data }) => {
      if (data) setGoal(data);
    });
  }, [profile]);

  if (loading || !profile) {
    return <p className="eyebrow px-4 py-8">Loading…</p>;
  }

  const today = todayInTz(profile.timezone);
  const dailyMap = dailyWeightsFromEntries(entries);
  const average = sevenDayAverage(dailyMap, today);
  const latestEntry = entries.reduce(
    (latest, e) => (!latest || new Date(e.logged_at) > new Date(latest.logged_at) ? e : latest),
    null
  );

  const logEntry = async (rawValue) => {
    setError(null);
    const weightLbs = displayToLbs(rawValue, profile.unit_preference);
    if (!weightLbs || weightLbs <= 0) {
      setError('Enter a valid weight.');
      return;
    }
    const now = new Date();
    const { error: insertError } = await supabase.from('entries').insert({
      user_id: profile.id,
      logged_at: now.toISOString(),
      local_date: today,
      tz_at_entry: profile.timezone,
      weight_lbs: weightLbs,
    });
    if (insertError) {
      setError(insertError.message);
      return;
    }

    const { data: freshEntries } = await supabase
      .from('entries')
      .select('*')
      .eq('user_id', profile.id)
      .order('local_date', { ascending: true });
    setEntries(freshEntries || []);

    const freshMap = dailyWeightsFromEntries(freshEntries || []);
    const freshAverage = sevenDayAverage(freshMap, today);

    await checkConsistencyAchievements({ entries: freshEntries || [], profile });
    await checkMilestoneMover({ startingWeightLbs: profile.starting_weight_lbs, currentAverageLbs: freshAverage });

    const { data: updatedGoal } = await supabase.rpc('evaluate_active_goal');
    if (updatedGoal !== null) setGoal(updatedGoal);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="site-card">
        {error && <p className="text-alert text-sm mb-3">{error}</p>}
        <EntryForm unit={profile.unit_preference} onSubmit={logEntry} />
        {entries.length > 0 && (
          <button
            className="mt-3 text-sm font-semibold text-blueprint-dark hover:underline"
            onClick={() => setFlexOpen(true)}
          >
            Flex? 💪
          </button>
        )}
      </div>

      {flexOpen && (
        <FlexModal
          onClose={() => setFlexOpen(false)}
          latestEntry={latestEntry}
          currentAverageLbs={average}
          goal={goal}
          unit={profile.unit_preference}
        />
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="site-card accent-card-blueprint md:col-span-1 flex flex-col justify-center items-center text-center">
          <p className="eyebrow">7-day average</p>
          <p className="font-mono text-4xl text-blueprint-dark mt-2">
            {average !== null ? formatWeight(average, profile.unit_preference, 1) : '—'}
          </p>
          <p className="text-sm text-ink/70 mt-1">
            Starting point: {formatWeight(profile.starting_weight_lbs, profile.unit_preference)}
          </p>
        </div>

        <div className="md:col-span-2">
          <GoalProgressCard goal={goal} currentAverageLbs={average} unit={profile.unit_preference} />
        </div>
      </div>
    </div>
  );
}
