-- ============================================================================
-- Adds a flag so the welcome tutorial shows automatically once per account,
-- and can still be reopened manually any time via the help icon.
-- Run this in the SQL Editor in addition to 0001_init.sql (which you've
-- already run) — don't re-run 0001.
-- ============================================================================

alter table public.profiles
  add column if not exists has_completed_tutorial boolean not null default false;
