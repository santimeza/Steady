# Steady — Weight Tracker

A hosted weight tracker: daily weigh-ins, goals (lose/gain/maintain) with
animated progress, achievements, and a lightweight friends/cheers system.
Built to run entirely on free tiers: **React on Vercel** + **Supabase**
(Postgres + Auth).

This has been built and verified as far as it can be without a real
Supabase project: the frontend builds cleanly (`npm run build`), and the
entire SQL migration — schema, RLS policies, and every Postgres function
(7-day average with gap carry-forward, goal completion, achievement
awarding) — was run and exercised against a local Postgres instance with a
stubbed `auth` schema. You'll still want to click through the app once
against your real project before sharing it with friends.

---

## 1. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) → New project (free tier).
2. Once it's up, go to **Project Settings → API** and copy:
   - Project URL
   - `anon` public API key

## 2. Run the database migration

1. Open the **SQL Editor** in your Supabase dashboard.
2. Paste in the full contents of `supabase/migrations/0001_init.sql` and run it.
   - This creates every table, RLS policy, trigger, and function the app needs.
   - It's a single idempotent-ish script for a fresh project — don't run it
     twice without dropping the tables first.

## 3. Turn off email confirmation

Since accounts use a username (mapped internally to a placeholder address,
never seen by the user) rather than a real email at signup:

1. **Authentication → Providers → Email**
2. Turn **off** "Confirm email"

This is required, otherwise Supabase will hold new signups in an
unconfirmed state waiting for a confirmation email that will never arrive
at the placeholder address.

## 4. (Optional but recommended) Password recovery email sending

Login is by username, so Supabase's built-in "reset password by email" flow
can't be used directly. Instead, `supabase/functions/request-password-reset`
is a small Edge Function that looks up a user's optional recovery email by
username and sends them a real Supabase recovery link.

To deploy it:

```bash
supabase functions deploy request-password-reset --project-ref YOUR-PROJECT-REF
```

Then set these secrets on the project (Project Settings → Edge Functions →
Secrets, or via CLI):

```bash
supabase secrets set RESEND_API_KEY=your-resend-key RESEND_FROM_ADDRESS="Steady <noreply@yourdomain.com>"
```

The function code is written against [Resend](https://resend.com) (they
have a free tier), but the block that actually sends the email is isolated
near the bottom of `index.ts` — swap in Postmark, SMTP, or anything else if
you'd rather. **Until this is deployed and configured, "Forgot password"
requests are logged to the function's console instead of emailed** — so
recovery links can still be found for testing (Supabase Dashboard → Edge
Functions → Logs), but real users won't receive anything until it's wired up.

Accounts created without a recovery email have no password-recovery path —
this is called out on the signup and forgot-password screens, matching the
spec's accepted tradeoff.

## 5. Configure the frontend

```bash
cp .env.example .env
```

Fill in your Project URL and anon key from step 1.

```bash
npm install
npm run dev       # local development
npm run build     # production build, outputs to dist/
```

## 6. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. Import it in Vercel (framework preset: **Vite**).
3. Add the two environment variables from your `.env` (`VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY`) in the Vercel project settings.
4. Deploy. That's it — no server to run, no build step beyond `vite build`.

---

## Notes on how a few things were implemented

**Username + password auth, no email required.** Supabase Auth is built
around email/phone. To support pure username login, each account is given a
synthetic address at signup (`username@users.steady.internal`) that the
user never sees or types. Real recovery emails (if the user opts in) are
stored separately in `profiles.recovery_email` and are only ever used by the
Edge Function above.

**Daily weight & 7-day average are never stored** — they're derived from
raw entries every time, both in the frontend (`src/lib/weightMath.js`, for
your own dashboard) and in Postgres (`get_7day_average()`, for computing a
friend's or public profile's progress without exposing their raw entries).
Both implementations do the same thing: daily weight = lowest entry that
day, and any day with no entries carries forward the last known daily
weight rather than being skipped.

**Privacy model:** raw entries and goals are locked to their owner via Row
Level Security — no one else can query them directly, including friends.
The Friends feed and public profile page instead call
`get_public_progress(user_id)`, a single Postgres function that checks
visibility/display settings itself and returns only what that viewer is
allowed to see (a bare percent for "progress only" accounts, or the actual
numbers for "numbers & progress" accounts). This keeps the privacy logic in
one place instead of scattered across RLS policies and frontend filtering.

**No cron job (free tier friendly).** Maintain-goal success/failure and
lose/gain completion are evaluated by `evaluate_active_goal()`, called
opportunistically from the frontend (dashboard load, and right after
logging an entry) rather than on a schedule. It's guarded by
`last_checked_date` so a maintain goal's "days balanced" counter can't be
incremented twice in the same day even if the function fires more than once.

**Achievements** split two ways: streak/social/milestone ones
(`src/lib/achievements.js`) are computed client-side from the signed-in
user's own data (which they can already read) and awarded via a security-
definer RPC that only ever writes to the caller's own row — so there's
nothing to reverse-engineer by inspecting the frontend. Goal-completion
achievements (Goal Getter, Halfway There, Serial Achiever, Full Circle,
Balancing Act) are awarded server-side inside `evaluate_active_goal()`
itself, since that's the one place that already knows a goal just
transitioned state.

## A known limitation worth knowing about

Achievement-checking (other than goal completion) runs in the browser and
calls a permissive-but-scoped RPC (`award_achievement`, which only ever
touches `auth.uid()`'s own row). A user could in principle call that RPC
directly from the browser console to unlock an achievement early. Given the
honor-system spirit the spec sets for editable entry history, this felt
like a reasonable v1 tradeoff — but if that ever matters, the fix is moving
each check into a Postgres trigger/function instead of the client.

## Supabase free-tier pause

Free Supabase projects pause automatically after about a week without any
API activity, and need a manual "restore" click in the dashboard (or a
scheduled ping from something like a free cron service) to wake back up.
Not a blocker, just worth knowing before you link this to friends and it
goes quiet on you.

## What's not built (out of scope per the spec)

Comments/DMs, email verification/marketing, push notifications, CSV
export, body measurements beyond weight, per-entry notes.
