import { useState } from 'react';
import { displayToLbs, lbsToDisplay } from '../../lib/weightMath';

export default function GoalCreateForm({ unit, currentAverageLbs, onCreate }) {
  const [goalType, setGoalType] = useState('lose');
  const [targetType, setTargetType] = useState('relative_amount');
  const [targetValue, setTargetValue] = useState('');
  const [buffer, setBuffer] = useState('');
  const [useCurrentAverage, setUseCurrentAverage] = useState(currentAverageLbs !== null);
  const [manualStart, setManualStart] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const startingWeightLbs = useCurrentAverage ? currentAverageLbs : displayToLbs(manualStart, unit);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!startingWeightLbs || startingWeightLbs <= 0) {
      setError(useCurrentAverage ? "We don't have a 7-day average yet — log a few entries first, or enter a starting weight manually." : 'Enter a starting weight.');
      return;
    }
    const targetValueLbs = displayToLbs(targetValue, unit);
    if (!targetValueLbs || targetValueLbs <= 0) {
      setError(goalType === 'maintain' ? 'Enter a target weight to maintain around.' : 'Enter a target.');
      return;
    }
    let bufferLbs = null;
    if (goalType === 'maintain') {
      bufferLbs = displayToLbs(buffer, unit);
      if (!bufferLbs || bufferLbs <= 0) {
        setError('Enter a buffer range for your maintain goal.');
        return;
      }
    }

    setBusy(true);
    try {
      await onCreate({
        goal_type: goalType,
        target_type: goalType === 'maintain' ? 'specific_weight' : targetType,
        target_value_lbs: targetValueLbs,
        buffer_lbs: bufferLbs,
        starting_weight_lbs: startingWeightLbs,
        used_current_average: useCurrentAverage,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="site-card space-y-4">
      <div>
        <p className="eyebrow">New goal</p>
        <h2 className="font-display text-2xl text-blueprint-dark">What are you working toward?</h2>
      </div>

      {error && <p className="text-alert text-sm">{error}</p>}

      <div className="flex gap-2">
        {['lose', 'gain', 'maintain'].map((t) => (
          <button
            type="button"
            key={t}
            onClick={() => setGoalType(t)}
            className={`flex-1 rounded-sm border px-3 py-2 text-sm font-semibold capitalize transition-colors ${
              goalType === t ? 'bg-blueprint text-paper border-blueprint' : 'border-line text-ink/85 hover:border-blueprint'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {goalType !== 'maintain' && (
        <div>
          <label className="block text-sm font-semibold mb-1">Target</label>
          <div className="flex gap-2">
            <select className="input-field w-40" value={targetType} onChange={(e) => setTargetType(e.target.value)}>
              <option value="relative_amount">Amount to {goalType}</option>
              <option value="specific_weight">Specific weight</option>
            </select>
            <input
              type="number"
              step="0.1"
              className="input-field font-mono"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder={unit}
            />
          </div>
        </div>
      )}

      {goalType === 'maintain' && (
        <>
          <div>
            <label className="block text-sm font-semibold mb-1">Weight to maintain around</label>
            <input
              type="number"
              step="0.1"
              className="input-field font-mono"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder={unit}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Buffer (± {unit})</label>
            <input
              type="number"
              step="0.1"
              className="input-field font-mono"
              value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
              placeholder={`e.g. 2 ${unit}`}
            />
          </div>
        </>
      )}

      <div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={useCurrentAverage} onChange={(e) => setUseCurrentAverage(e.target.checked)} />
          Use my current 7-day average as the starting point
        </label>
        {useCurrentAverage ? (
          <input
            className="input-field font-mono mt-2 opacity-60"
            value={currentAverageLbs !== null ? lbsToDisplay(currentAverageLbs, unit).toFixed(1) : 'No data yet'}
            readOnly
          />
        ) : (
          <input
            type="number"
            step="0.1"
            className="input-field font-mono mt-2"
            value={manualStart}
            onChange={(e) => setManualStart(e.target.value)}
            placeholder={`Starting weight in ${unit}`}
          />
        )}
      </div>

      <button className="btn-primary w-full" disabled={busy}>
        {busy ? 'Creating…' : 'Create goal'}
      </button>
    </form>
  );
}
