-- ============================================================================
-- Flex upgrade: snapshots the sender's last weight, 7-day average, and goal
-- state at send time (so it's a fixed "here's how I was doing" moment, not
-- a live feed into someone else's data), enforces one flex per entry per
-- friend, and lets the recipient dismiss a flex without losing that history.
-- Run this in addition to 0001, 0002, and 0003.
-- ============================================================================

alter table public.flexes
  add column if not exists entry_id uuid references public.entries(id) on delete set null,
  add column if not exists weight_lbs numeric(6,2),
  add column if not exists seven_day_avg_lbs numeric(6,2),
  add column if not exists goal_type text check (goal_type is null or goal_type in ('lose', 'gain', 'maintain')),
  add column if not exists goal_percent numeric(5,1),
  add column if not exists goal_within_buffer boolean,
  add column if not exists dismissed_by_recipient boolean not null default false;

-- One flex per (sender, recipient, entry) — you can't flex the same
-- weigh-in to the same friend twice. Partial index so a later-deleted
-- entry (entry_id goes null) doesn't block anything.
create unique index if not exists flexes_unique_entry_per_friend
  on public.flexes (from_user_id, to_user_id, entry_id)
  where entry_id is not null;

-- ============================================================================
-- FUNCTION: dismiss_flex
-- Lets a recipient hide a flex from their own feed without touching the
-- sender's ability to see "have I already flexed this entry to them" —
-- a plain UPDATE policy would work too, but this keeps the write narrowly
-- scoped to exactly the one field a recipient should ever be able to touch.
-- ============================================================================
create or replace function public.dismiss_flex(p_flex_id uuid)
returns void
language sql
security definer set search_path = public
as $$
  update public.flexes
  set dismissed_by_recipient = true
  where id = p_flex_id and to_user_id = auth.uid();
$$;

grant execute on function public.dismiss_flex(uuid) to authenticated;
