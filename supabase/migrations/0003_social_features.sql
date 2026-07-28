-- ============================================================================
-- Social features batch: fixes pending-request visibility, defaults new
-- accounts to public, adds flexes, adds a kudos safety cap, adds friends-tab
-- activity tracking for the notification dot.
-- Run this in the SQL Editor in addition to 0001 and 0002.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- FIX: pending friend requests showed "@…" on both ends because the
-- profiles RLS policy only let PENDING parties see each other once a
-- friendship was 'accepted' — but you need to see who you're
-- accepting/declining before it's accepted. Widen it to include 'pending'.
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_public_own_or_friend" on public.profiles;

create policy "profiles_select_public_own_or_friend"
  on public.profiles for select
  using (
    visibility = 'public'
    or id = auth.uid()
    or exists (
      select 1 from public.friendships f
      where f.status in ('accepted', 'pending')
        and (
          (f.requester_id = auth.uid() and f.addressee_id = profiles.id)
          or (f.addressee_id = auth.uid() and f.requester_id = profiles.id)
        )
    )
  );

-- ----------------------------------------------------------------------------
-- New accounts default to public visibility (existing accounts unaffected —
-- this only changes what new rows get when visibility isn't specified).
-- ----------------------------------------------------------------------------
alter table public.profiles alter column visibility set default 'public';

-- ----------------------------------------------------------------------------
-- Tracks the last time this user opened the Friends tab, so the nav can show
-- a "new activity" dot for anything (requests/cheers/flexes) since then.
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists friends_tab_last_seen_at timestamptz not null default now();

-- ----------------------------------------------------------------------------
-- FLEXES: a friend-directed "check out my latest weigh-in" ping, distinct
-- from cheers (cheers react to someone else's progress; a flex is the
-- logger proactively sharing their own).
-- ----------------------------------------------------------------------------
create table public.flexes (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (from_user_id <> to_user_id)
);

create index flexes_to_user_idx on public.flexes (to_user_id, created_at desc);

alter table public.flexes enable row level security;

create policy "flexes_select_involved"
  on public.flexes for select
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

create policy "flexes_insert_between_friends"
  on public.flexes for insert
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

-- ----------------------------------------------------------------------------
-- Kudos (cheers) safety cap. Not a realistic ceiling anyone will hit — just
-- a sane guard rather than a truly unbounded counter.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_cheer_cap()
returns trigger
language plpgsql
as $$
declare
  v_count int;
begin
  select count(*) into v_count from public.cheers where to_user_id = new.to_user_id;
  if v_count >= 1000000 then
    raise exception 'This user has reached the maximum number of kudos (1,000,000).';
  end if;
  return new;
end;
$$;

drop trigger if exists cheers_cap_guard on public.cheers;
create trigger cheers_cap_guard
  before insert on public.cheers
  for each row execute procedure public.enforce_cheer_cap();
