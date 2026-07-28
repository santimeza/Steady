import { supabase } from '../supabaseClient';
import { daysBetween, isWeekendDate, hourInTz } from './dates';

async function award(key, { increment = false, minCount } = {}) {
  await supabase.rpc('award_achievement', {
    p_key: key,
    p_increment: increment,
    p_min_count: minCount ?? null,
  });
}

// Longest run of consecutive calendar days (by local_date) with at least one entry.
function longestStreak(localDates) {
  const unique = [...new Set(localDates)].sort();
  let longest = 0;
  let current = 0;
  let prev = null;
  for (const d of unique) {
    if (prev && daysBetween(prev, d) === 1) current += 1;
    else current = 1;
    longest = Math.max(longest, current);
    prev = d;
  }
  return longest;
}

// Longest run of consecutive *weekends* (Sat+Sun pairs) with entries on both days.
function consecutiveFullWeekends(localDates) {
  const set = new Set(localDates);
  const weekendDates = [...set].filter(isWeekendDate).sort();
  // Group into Sat/Sun pairs by ISO week isn't needed here — approximate by
  // checking, for each Saturday present, whether the following Sunday is also present.
  let longest = 0;
  let current = 0;
  for (const d of weekendDates) {
    const dow = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (dow === 6) {
      const sunday = new Date(`${d}T00:00:00Z`);
      sunday.setUTCDate(sunday.getUTCDate() + 1);
      const sundayStr = sunday.toISOString().slice(0, 10);
      if (set.has(sundayStr)) {
        current += 1;
        longest = Math.max(longest, current);
      } else {
        current = 0;
      }
    }
  }
  return longest; // number of consecutive full weekends
}

// Call after logging a new entry. `profile` needs { id, timezone, starting_weight_lbs }.
export async function checkConsistencyAchievements({ entries, profile }) {
  const localDates = entries.map((e) => e.local_date);
  const streak = longestStreak(localDates);

  if (streak >= 3) await award('streak_starter');
  if (streak >= 7) await award('week_one');
  if (streak >= 30) await award('iron_will');

  if (entries.length >= 100) await award('century_club');

  const lateNight = entries.filter((e) => {
    const h = hourInTz(new Date(e.logged_at), profile.timezone);
    return h >= 23;
  }).length;
  if (lateNight >= 5) await award('midnight_oil');

  const earlyMorning = entries.filter((e) => {
    const h = hourInTz(new Date(e.logged_at), profile.timezone);
    return h < 6;
  }).length;
  if (earlyMorning >= 5) await award('early_bird');

  // 4 consecutive full weekends ~= "a month straight"
  if (consecutiveFullWeekends(localDates) >= 4) await award('weekend_warrior');

  // Welcome Back: most recent entry follows a 7+ day gap from the one before it.
  const sortedDates = [...new Set(localDates)].sort();
  if (sortedDates.length >= 2) {
    const last = sortedDates[sortedDates.length - 1];
    const prev = sortedDates[sortedDates.length - 2];
    if (daysBetween(prev, last) >= 8) await award('welcome_back');
  }
}

export async function checkMilestoneMover({ startingWeightLbs, currentAverageLbs }) {
  if (currentAverageLbs === null) return;
  const totalProgressLbs = Math.abs(startingWeightLbs - currentAverageLbs);
  const milestones = Math.floor(totalProgressLbs / 10);
  if (milestones >= 1) await award('milestone_mover', { minCount: milestones });
}

export async function onFirstGoalCreated() {
  await award('first_steps');
}

export async function checkSocialAchievements({ friendCount, cheersSentCount, cheersReceivedCount }) {
  if (friendCount >= 1) await award('social_butterfly');
  if (friendCount >= 5) await award('cheerleader');
  if (cheersSentCount >= 1) await award('team_player');
  if (cheersReceivedCount >= 25) await award('crowd_favorite');
}
