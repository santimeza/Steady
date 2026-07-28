import { Link } from 'react-router-dom';
import MiningCrew from '../StickFigures/MiningCrew';
import ConstructionCrew from '../StickFigures/ConstructionCrew';
import TightropeWalker from '../StickFigures/TightropeWalker';
import { formatWeight, goalPercent, resolveGoalTarget, withinMaintainBuffer } from '../../lib/weightMath';

export default function GoalProgressCard({ goal, currentAverageLbs, unit }) {
  if (!goal) {
    return (
      <div className="site-card text-center space-y-3">
        <p className="text-ink/85">No active goal yet — set one to see your progress come to life.</p>
        <Link to="/goals" className="btn-primary inline-flex">
          Create a goal
        </Link>
      </div>
    );
  }

  const target = resolveGoalTarget(goal);

  if (goal.goal_type === 'maintain') {
    const within = withinMaintainBuffer(goal, currentAverageLbs);
    return (
      <div className="site-card space-y-3">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Maintain goal</p>
          <span className={`text-xs font-mono ${within ? 'text-progress-green' : 'text-alert'}`}>
            {within ? 'balanced' : 'off balance'}
          </span>
        </div>
        <TightropeWalker withinBuffer={within !== false} daysBalanced={goal.days_balanced} />
        <p className="text-sm text-ink/85">
          Staying within {formatWeight(goal.buffer_lbs, unit)} of {formatWeight(goal.starting_weight_lbs, unit)}.
        </p>
      </div>
    );
  }

  const percent = goalPercent(goal, currentAverageLbs);
  const Animation = goal.goal_type === 'lose' ? MiningCrew : ConstructionCrew;

  return (
    <div className="site-card space-y-3">
      <div className="flex items-center justify-between">
        <p className="eyebrow">{goal.goal_type === 'lose' ? 'Lose weight goal' : 'Gain weight goal'}</p>
        <span className="text-xs font-mono text-blueprint-dark">{Math.round(percent)}%</span>
      </div>
      <Animation percent={percent} />
      <p className="text-sm text-ink/85">
        {formatWeight(goal.starting_weight_lbs, unit)} → {formatWeight(target, unit)}
      </p>
    </div>
  );
}
