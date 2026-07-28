import { addDays } from './dates';

const LBS_PER_KG = 2.2046226218;

export function lbsToDisplay(lbs, unit) {
  if (lbs === null || lbs === undefined) return null;
  return unit === 'kg' ? lbs / LBS_PER_KG : lbs;
}

export function displayToLbs(value, unit) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  return unit === 'kg' ? n * LBS_PER_KG : n;
}

export function formatWeight(lbs, unit, digits = 1) {
  const v = lbsToDisplay(lbs, unit);
  if (v === null) return '—';
  return `${v.toFixed(digits)} ${unit}`;
}

// Groups raw entries (each { local_date, weight_lbs }) into a map of
// local_date -> lowest weight logged that day ("daily weight").
export function dailyWeightsFromEntries(entries) {
  const byDay = new Map();
  for (const e of entries) {
    const current = byDay.get(e.local_date);
    if (current === undefined || e.weight_lbs < current) {
      byDay.set(e.local_date, e.weight_lbs);
    }
  }
  return byDay;
}

// Builds the last `windowDays` calendar days ending at `endDate` (inclusive),
// carrying forward the last known daily weight into any gap day, per spec.
// Returns [{ date, weight, carried }], where `carried` marks a filled gap.
export function fillDailySeries(dailyWeightsMap, endDate, windowDays = 7) {
  const series = [];
  let lastKnown = null;

  // Walk backward from endDate to find the first known value at/before it,
  // in case the window itself starts on a gap day.
  const startDate = addDays(endDate, -(windowDays - 1));

  // Find the most recent known weight at or before startDate, if any,
  // so the first day(s) of the window can carry forward correctly too.
  const sortedDays = [...dailyWeightsMap.keys()].sort();
  for (const d of sortedDays) {
    if (d <= startDate) lastKnown = dailyWeightsMap.get(d);
    else break;
  }

  for (let i = 0; i < windowDays; i++) {
    const date = addDays(startDate, i);
    const known = dailyWeightsMap.get(date);
    if (known !== undefined) {
      lastKnown = known;
      series.push({ date, weight: known, carried: false });
    } else {
      series.push({ date, weight: lastKnown, carried: lastKnown !== null });
    }
  }
  return series;
}

export function sevenDayAverage(dailyWeightsMap, endDate) {
  const series = fillDailySeries(dailyWeightsMap, endDate, 7);
  const known = series.filter((d) => d.weight !== null);
  if (known.length === 0) return null;
  const sum = known.reduce((acc, d) => acc + d.weight, 0);
  return Math.round((sum / known.length) * 100) / 100;
}

// Resolves the absolute target weight for a goal, anchored to *that goal's*
// own starting weight (never the account's all-time starting weight).
export function resolveGoalTarget(goal) {
  if (goal.goal_type === 'maintain') return goal.starting_weight_lbs;
  if (goal.target_type === 'specific_weight') return goal.target_value_lbs;
  return goal.goal_type === 'lose'
    ? goal.starting_weight_lbs - goal.target_value_lbs
    : goal.starting_weight_lbs + goal.target_value_lbs;
}

export function goalPercent(goal, currentAverage) {
  if (goal.goal_type === 'maintain') return null;
  const target = resolveGoalTarget(goal);
  if (currentAverage === null || goal.starting_weight_lbs === target) return 0;
  const raw =
    goal.goal_type === 'lose'
      ? ((goal.starting_weight_lbs - currentAverage) / (goal.starting_weight_lbs - target)) * 100
      : ((currentAverage - goal.starting_weight_lbs) / (target - goal.starting_weight_lbs)) * 100;
  return Math.max(0, Math.min(100, raw));
}

export function withinMaintainBuffer(goal, currentAverage) {
  if (currentAverage === null) return null;
  return Math.abs(currentAverage - goal.starting_weight_lbs) <= goal.buffer_lbs;
}
