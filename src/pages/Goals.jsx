import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import GoalProgressCard from '../components/Dashboard/GoalProgressCard';
import GoalCreateForm from '../components/Goals/GoalCreateForm';
import GoalHistory from '../components/Goals/GoalHistory';
import { todayInTz } from '../lib/dates';
import { dailyWeightsFromEntries, sevenDayAverage } from '../lib/weightMath';
import { onFirstGoalCreated } from '../lib/achievements';

export default function Goals() {
  const { profile } = useAuth();
  const [activeGoal, setActiveGoal] = useState(null);
  const [pastGoals, setPastGoals] = useState([]);
  const [average, setAverage] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const [{ data: goals }, { data: entries }] = await Promise.all([
      supabase.from('goals').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('entries').select('local_date, weight_lbs').eq('user_id', profile.id),
    ]);
    setActiveGoal((goals || []).find((g) => g.status === 'active') || null);
    setPastGoals((goals || []).filter((g) => g.status !== 'active'));
    const dailyMap = dailyWeightsFromEntries(entries || []);
    setAverage(sevenDayAverage(dailyMap, todayInTz(profile.timezone)));
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    load();
  }, [load]);

  const createGoal = async (payload) => {
    const isFirstEver = pastGoals.length === 0 && !activeGoal;
    const { data, error } = await supabase
      .from('goals')
      .insert({ user_id: profile.id, ...payload })
      .select()
      .single();
    if (error) throw error;
    setActiveGoal(data);
    if (isFirstEver) await onFirstGoalCreated();
  };

  const abandonGoal = async () => {
    if (!confirm('Abandon this goal? You can start a new one right after.')) return;
    await supabase.from('goals').update({ status: 'abandoned', completed_at: new Date().toISOString() }).eq('id', activeGoal.id);
    load();
  };

  if (loading || !profile) return <p className="eyebrow px-4 py-8">Loading…</p>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <h1 className="font-display text-3xl text-blueprint-dark">Goals</h1>

      {activeGoal ? (
        <div className="space-y-3">
          <GoalProgressCard goal={activeGoal} currentAverageLbs={average} unit={profile.unit_preference} />
          <button className="btn-secondary text-sm" onClick={abandonGoal}>
            Abandon this goal
          </button>
        </div>
      ) : (
        <GoalCreateForm unit={profile.unit_preference} currentAverageLbs={average} onCreate={createGoal} />
      )}

      <GoalHistory goals={pastGoals} unit={profile.unit_preference} />
    </div>
  );
}
