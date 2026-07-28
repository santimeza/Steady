import { formatWeight, resolveGoalTarget } from '../../lib/weightMath';

const STATUS_STYLES = {
  completed: 'text-progress-green',
  failed: 'text-alert',
  abandoned: 'text-ink/65',
};

export default function GoalHistory({ goals, unit }) {
  if (goals.length === 0) return null;

  return (
    <div className="site-card">
      <p className="eyebrow mb-3">Past goals</p>
      <div className="space-y-2">
        {goals.map((g) => (
          <div key={g.id} className="flex items-center justify-between text-sm border-b border-line/70 last:border-0 py-2">
            <span className="capitalize font-semibold">{g.goal_type}</span>
            <span className="text-ink/75">
              {formatWeight(g.starting_weight_lbs, unit)} → {formatWeight(resolveGoalTarget(g), unit)}
            </span>
            <span className={`font-mono uppercase text-xs ${STATUS_STYLES[g.status] || ''}`}>{g.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
