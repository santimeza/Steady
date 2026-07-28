-- ============================================================================
-- Steady — Weight Tracker
-- Initial schema, RLS policies, and helper functions
-- Run this against a fresh Supabase project (SQL Editor, or `supabase db push`)
-- ============================================================================

create extension if not exists "pgcrypto"; -- for gen_random_uuid()

-- ----------------------------------------------------------------------------
-- PROFILES
-- One row per auth.users row. Holds everything that isn't handled by
-- Supabase Auth itself (username/password/hash live in auth.users).
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  recovery_email text null,
  unit_preference text not null default 'lbs' check (unit_preference in ('lbs', 'kg')),
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  public_display text not null default 'progress_only' check (public_display in ('numbers', 'progress_only')),
  starting_weight_lbs numeric(6,2) not null,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now()
);

-- Username lookups are case-insensitive in practice; enforce a unique
-- lowercase index so "Alex" and "alex" can't both be claimed.
create unique index profiles_username_lower_idx on public.profiles (lower(username));

-- ----------------------------------------------------------------------------
-- WEIGH-IN ENTRIES
-- Raw log entries. Daily weight & 7-day average are derived, never stored.
-- ----------------------------------------------------------------------------
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  logged_at timestamptz not null default now(),   -- the actual instant logged
  local_date date not null,                        -- calendar day in the user's tz at logging time
  tz_at_entry text not null,                        -- IANA tz captured at entry time, for audit/debugging
  weight_lbs numeric(6,2) not null check (weight_lbs > 0 and weight_lbs < 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index entries_user_date_idx on public.entries (user_id, local_date);

-- ----------------------------------------------------------------------------
-- GOALS
-- Only one 'active' goal per user, enforced by a partial unique index.
-- ----------------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_type text not null check (goal_type in ('lose', 'gain', 'maintain')),
  target_type text not null check (target_type in ('specific_weight', 'relative_amount')),
  -- for target_type = 'specific_weight': the absolute target, in lbs
  -- for target_type = 'relative_amount': lbs to lose/gain from the goal's starting weight
  target_value_lbs numeric(6,2) not null check (target_value_lbs > 0),
  buffer_lbs numeric(5,2) null check (buffer_lbs is null or buffer_lbs > 0), -- maintain goals only
  starting_weight_lbs numeric(6,2) not null,
  used_current_average boolean not null default false,
  status text not null default 'active' check (status in ('active', 'completed', 'failed', 'abandoned')),
  days_balanced int not null default 0, -- maintain-goal stat, kept even after failure
  last_checked_date date null, -- guards evaluate_active_goal() against double-counting a day
  created_at timestamptz not null default now(),
  completed_at timestamptz null
);

create unique index goals_one_active_per_user on public.goals (user_id) where (status = 'active');
create index goals_user_idx on public.goals (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- FRIENDSHIPS
-- One row per request; status flips to 'accepted' or 'declined'.
-- ----------------------------------------------------------------------------
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz null,
  check (requester_id <> addressee_id)
);

create unique index friendships_pair_idx on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

-- ----------------------------------------------------------------------------
-- CHEERS
-- ----------------------------------------------------------------------------
create table public.cheers (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (from_user_id <> to_user_id)
);

create index cheers_to_user_idx on public.cheers (to_user_id);

-- ----------------------------------------------------------------------------
-- ACHIEVEMENTS
-- ----------------------------------------------------------------------------
create table public.achievement_definitions (
  key text primary key,
  category text not null check (category in ('consistency', 'progress', 'social')),
  name text not null,
  description text not null,
  repeatable boolean not null default false
);

insert into public.achievement_definitions (key, category, name, description, repeatable) values
  ('fresh_start', 'consistency', 'Fresh Start', 'Created your account', false),
  ('streak_starter', 'consistency', 'Streak Starter', '3-day logging streak', false),
  ('week_one', 'consistency', 'Week One', '7-day logging streak', false),
  ('iron_will', 'consistency', 'Iron Will', '30-day logging streak', false),
  ('midnight_oil', 'consistency', 'Burning the Midnight Oil', '5+ entries logged after 11pm', false),
  ('early_bird', 'consistency', 'Early Bird', '5+ entries logged before 6am', false),
  ('weekend_warrior', 'consistency', 'Weekend Warrior', 'Logged every weekend for a month straight', false),
  ('century_club', 'consistency', 'Century Club', '100 total entries logged', false),
  ('welcome_back', 'consistency', 'Welcome Back', 'Logged an entry after a 7+ day gap', false),
  ('first_steps', 'progress', 'First Steps', 'First goal ever created', false),
  ('halfway_there', 'progress', 'Halfway There', '50% progress on a goal', false),
  ('goal_getter', 'progress', 'Goal Getter', 'First goal completed', false),
  ('serial_achiever', 'progress', 'Serial Achiever', '5 goals completed', false),
  ('milestone_mover', 'progress', 'Milestone Mover', 'Every 10 lbs of total progress', true),
  ('balancing_act', 'progress', 'Balancing Act', 'Completed your first maintain goal', false),
  ('full_circle', 'progress', 'Full Circle', 'Completed a goal, then completed another in the opposite direction', false),
  ('social_butterfly', 'social', 'Social Butterfly', 'Added your first friend', false),
  ('cheerleader', 'social', 'Cheerleader', 'Added 5 friends', false),
  ('team_player', 'social', 'Team Player', 'Sent your first cheer', false),
  ('crowd_favorite', 'social', 'Crowd Favorite', 'Received 25 cheers total', false);

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_key text not null references public.achievement_definitions(key),
  count int not null default 1,
  first_unlocked_at timestamptz not null default now(),
  last_unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

-- ============================================================================
-- Auto-create a profile row whenever someone signs up via Supabase Auth.
-- Username and starting weight are passed through auth signup metadata.
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, starting_weight_lbs, unit_preference, timezone, recovery_email)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    coalesce((new.raw_user_meta_data ->> 'starting_weight_lbs')::numeric, 0),
    coalesce(new.raw_user_meta_data ->> 'unit_preference', 'lbs'),
    coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC'),
    new.raw_user_meta_data ->> 'recovery_email'
  );

  insert into public.user_achievements (user_id, achievement_key)
  values (new.id, 'fresh_start');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep entries.updated_at current on edit.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger entries_touch_updated_at
  before update on public.entries
  for each row execute procedure public.touch_updated_at();

-- ============================================================================
-- FUNCTION: get_7day_average
-- Daily weight = lowest entry per local calendar day. Gaps carry forward the
-- last known daily weight (LOCF) rather than being skipped. Security definer
-- so it can also be used to evaluate *other* users' progress for the public
-- friend feed, without granting direct SELECT on entries.
-- ============================================================================
create or replace function public.get_7day_average(p_user_id uuid, p_as_of date default null)
returns numeric
language sql
stable
security definer set search_path = public
as $$
  with tz as (
    select coalesce(p_as_of, (now() at time zone (select timezone from public.profiles where id = p_user_id))::date) as ref_date
  ),
  days as (
    select generate_series((select ref_date from tz) - 6, (select ref_date from tz), interval '1 day')::date as d
  ),
  daily as (
    select local_date, min(weight_lbs) as w
    from public.entries
    where user_id = p_user_id and local_date <= (select ref_date from tz)
    group by local_date
  ),
  filled as (
    select
      d.d,
      (select w from daily where local_date <= d.d order by local_date desc limit 1) as w
    from days d
  )
  select round(avg(w), 2) from filled where w is not null;
$$;

grant execute on function public.get_7day_average(uuid, date) to authenticated;

-- ============================================================================
-- FUNCTION: goal_target_and_percent
-- Given a goal row and a current 7-day average, resolves the absolute target
-- weight (relative-amount goals are anchored to *that goal's* starting
-- weight, not the account's all-time starting weight) and a 0-100 percent.
-- ============================================================================
create or replace function public.goal_target_and_percent(p_goal public.goals, p_current_avg numeric)
returns jsonb
language plpgsql
stable
as $$
declare
  v_target numeric;
  v_percent numeric;
begin
  if p_goal.goal_type = 'maintain' then
    return jsonb_build_object(
      'target_weight_lbs', p_goal.starting_weight_lbs,
      'within_buffer', (p_current_avg is not null and abs(p_current_avg - p_goal.starting_weight_lbs) <= p_goal.buffer_lbs)
    );
  end if;

  if p_goal.target_type = 'specific_weight' then
    v_target := p_goal.target_value_lbs;
  elsif p_goal.goal_type = 'lose' then
    v_target := p_goal.starting_weight_lbs - p_goal.target_value_lbs;
  else -- gain, relative_amount
    v_target := p_goal.starting_weight_lbs + p_goal.target_value_lbs;
  end if;

  if p_current_avg is null or p_goal.starting_weight_lbs = v_target then
    v_percent := 0;
  elsif p_goal.goal_type = 'lose' then
    v_percent := (p_goal.starting_weight_lbs - p_current_avg) / (p_goal.starting_weight_lbs - v_target) * 100;
  else
    v_percent := (p_current_avg - p_goal.starting_weight_lbs) / (v_target - p_goal.starting_weight_lbs) * 100;
  end if;

  v_percent := greatest(0, least(100, coalesce(v_percent, 0)));

  return jsonb_build_object('target_weight_lbs', v_target, 'percent', round(v_percent, 1));
end;
$$;

-- ============================================================================
-- FUNCTION: evaluate_active_goal
-- Call after logging an entry, and opportunistically on dashboard load.
-- Operates only on auth.uid()'s own active goal (never takes a target user
-- id), so it's safe to expose to any authenticated caller. Handles:
--   - lose/gain completion when the 7-day average reaches the target
--   - maintain success/failure against the buffer, once per calendar day
--   - awarding the relevant progress achievements
-- ============================================================================
create or replace function public.evaluate_active_goal()
returns public.goals
language plpgsql
security definer set search_path = public
as $$
declare
  v_goal public.goals%rowtype;
  v_avg numeric;
  v_calc jsonb;
  v_today date;
  v_total_completed int;
  v_prior_goal_type text;
begin
  select * into v_goal from public.goals where user_id = auth.uid() and status = 'active' for update;
  if not found then
    return null;
  end if;

  v_today := (now() at time zone (select timezone from public.profiles where id = auth.uid()))::date;

  v_avg := public.get_7day_average(auth.uid(), v_today);
  v_calc := public.goal_target_and_percent(v_goal, v_avg);

  if v_goal.goal_type = 'maintain' then
    if v_goal.last_checked_date is distinct from v_today then
      if (v_calc ->> 'within_buffer')::boolean then
        update public.goals set days_balanced = days_balanced + 1, last_checked_date = v_today
          where id = v_goal.id returning * into v_goal;
        perform public.award_achievement('balancing_act', false); -- only takes effect on first completion, see below
      else
        update public.goals set status = 'failed', completed_at = now(), last_checked_date = v_today
          where id = v_goal.id returning * into v_goal;
      end if;
    end if;
  else
    if v_avg is not null and (v_calc ->> 'percent')::numeric >= 100 then
      update public.goals set status = 'completed', completed_at = now()
        where id = v_goal.id returning * into v_goal;

      perform public.award_achievement('goal_getter', false);

      select count(*) into v_total_completed from public.goals
        where user_id = auth.uid() and status = 'completed';
      if v_total_completed >= 5 then
        perform public.award_achievement('serial_achiever', false);
      end if;

      select goal_type into v_prior_goal_type from public.goals
        where user_id = auth.uid() and status = 'completed' and id <> v_goal.id
        order by completed_at desc limit 1;
      if v_prior_goal_type is not null and v_prior_goal_type <> v_goal.goal_type then
        perform public.award_achievement('full_circle', false);
      end if;

      if v_goal.goal_type = 'maintain' then
        perform public.award_achievement('balancing_act', false);
      end if;
    elsif v_avg is not null and (v_calc ->> 'percent')::numeric >= 50 then
      perform public.award_achievement('halfway_there', false);
    end if;
  end if;

  return v_goal;
end;
$$;

grant execute on function public.evaluate_active_goal() to authenticated;

-- ============================================================================
-- FUNCTION: search_profiles
-- Username search for sending friend requests. Deliberately not restricted
-- to public profiles — finding someone to friend shouldn't require them to
-- have made their weight data public. Only username + id are exposed here.
-- ============================================================================
create or replace function public.search_profiles(p_query text)
returns table (id uuid, username text)
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.username
  from public.profiles p
  where p.id <> auth.uid()
    and p.username ilike '%' || p_query || '%'
  order by p.username
  limit 20;
$$;

grant execute on function public.search_profiles(text) to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.goals enable row level security;
alter table public.friendships enable row level security;
alter table public.cheers enable row level security;
alter table public.achievement_definitions enable row level security;
alter table public.user_achievements enable row level security;

-- profiles: anyone signed in can see public profiles' basic row; everyone
-- can see their own; accepted friends can see each other's basic row too
-- (friendship isn't gated by the private/public toggle — only weight data is,
-- via get_public_progress below).
create policy "profiles_select_public_own_or_friend"
  on public.profiles for select
  using (
    visibility = 'public'
    or id = auth.uid()
    or exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = auth.uid() and f.addressee_id = profiles.id)
          or (f.addressee_id = auth.uid() and f.requester_id = profiles.id)
        )
    )
  );

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid());

-- profile row itself is inserted by the trigger (security definer), not directly by clients.

-- entries: strictly owner-only. Other users never read raw entries directly;
-- they only see aggregated progress via get_public_progress() below.
create policy "entries_all_own"
  on public.entries for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- goals: owner-only direct access, same reasoning as entries.
create policy "goals_all_own"
  on public.goals for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- friendships: either side of the relationship can see/respond to it.
create policy "friendships_select_involved"
  on public.friendships for select
  using (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "friendships_insert_as_requester"
  on public.friendships for insert
  with check (requester_id = auth.uid());

create policy "friendships_update_involved"
  on public.friendships for update
  using (requester_id = auth.uid() or addressee_id = auth.uid());

create policy "friendships_delete_involved"
  on public.friendships for delete
  using (requester_id = auth.uid() or addressee_id = auth.uid());

-- cheers: readable by sender/recipient; sendable only if the two are accepted friends.
create policy "cheers_select_involved"
  on public.cheers for select
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

create policy "cheers_insert_between_friends"
  on public.cheers for insert
  with check (
    from_user_id = auth.uid()
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = auth.uid() and f.addressee_id = to_user_id)
          or (f.addressee_id = auth.uid() and f.requester_id = to_user_id)
        )
    )
  );

-- achievement_definitions: readable by any signed-in user (static reference data).
create policy "achievement_definitions_select_all"
  on public.achievement_definitions for select
  using (auth.role() = 'authenticated');

-- user_achievements: owner always; others only if the owner's profile is public.
create policy "user_achievements_select_own_or_public"
  on public.user_achievements for select
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = user_id and p.visibility = 'public')
  );

-- user_achievements rows are written only by the security-definer function below,
-- never directly by clients (no insert/update policy => default deny).

-- ============================================================================
-- FUNCTION: award_achievement
-- Idempotent upsert used by the client after key actions (log entry, friend,
-- cheer, goal completion). Security definer so it can write to
-- user_achievements despite the deny-by-default policy above, but it only
-- ever awards to auth.uid() — never to an arbitrary user_id.
-- ============================================================================
create or replace function public.award_achievement(p_key text, p_increment boolean default false, p_min_count int default null)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_achievements (user_id, achievement_key, count)
  values (auth.uid(), p_key, coalesce(p_min_count, 1))
  on conflict (user_id, achievement_key) do update
    set count = greatest(
          case when p_increment then public.user_achievements.count + 1 else public.user_achievements.count end,
          coalesce(p_min_count, 0)
        ),
        last_unlocked_at = now();
end;
$$;

grant execute on function public.award_achievement(text, boolean, int) to authenticated;

-- ============================================================================
-- FUNCTION: get_public_progress
-- Read-only, security-definer aggregation used by the Friends feed and public
-- profile view. Respects the target's visibility + public_display settings
-- entirely server-side, so raw entries/goals never need their own public
-- SELECT policy.
-- ============================================================================
create or replace function public.get_public_progress(target_user_id uuid)
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_goal public.goals%rowtype;
  v_is_self boolean;
  v_avg numeric;
  v_calc jsonb;
  v_result jsonb;
begin
  select * into v_profile from public.profiles where id = target_user_id;
  if not found then
    return null;
  end if;

  v_is_self := (target_user_id = auth.uid());

  if not v_is_self and v_profile.visibility <> 'public' then
    return null; -- private profile, not visible to this viewer
  end if;

  select * into v_goal from public.goals
    where user_id = target_user_id and status = 'active'
    order by created_at desc limit 1;

  v_result := jsonb_build_object(
    'username', v_profile.username,
    'visibility', v_profile.visibility,
    'public_display', v_profile.public_display,
    'has_active_goal', (v_goal.id is not null)
  );

  if v_goal.id is not null then
    v_avg := public.get_7day_average(target_user_id);
    v_calc := public.goal_target_and_percent(v_goal, v_avg);

    v_result := v_result || jsonb_build_object(
      'goal_type', v_goal.goal_type,
      'goal_status', v_goal.status,
      'days_balanced', v_goal.days_balanced
    );

    if v_goal.goal_type = 'maintain' then
      v_result := v_result || jsonb_build_object('within_buffer', v_calc -> 'within_buffer');
    else
      v_result := v_result || jsonb_build_object('percent', v_calc -> 'percent');
    end if;

    -- Numbers are only included for self, or for public profiles that opted
    -- into 'numbers' display. Otherwise only percent/within_buffer above.
    if v_is_self or v_profile.public_display = 'numbers' then
      v_result := v_result || jsonb_build_object(
        'current_7day_average_lbs', v_avg,
        'starting_weight_lbs', v_goal.starting_weight_lbs,
        'target_weight_lbs', v_calc -> 'target_weight_lbs',
        'buffer_lbs', v_goal.buffer_lbs
      );
    end if;
  end if;

  return v_result;
end;
$$;

grant execute on function public.get_public_progress(uuid) to authenticated;
