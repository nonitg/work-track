# Work Track

A phone-first training log. Opens instantly, works with no signal, and logs a set in one tap.

Live at https://work-track-kappa.vercel.app

## How it works

```
phone (Preact app + service worker)
  localStorage: last server copy + outbox of unsent changes
      |  POST /api/sync  [changes]  ->  full state
Vercel function (sfo1): checks the passcode cookie
      |  one RPC call
Supabase Postgres: public.sync(ops) saves the changes and returns everything
```

- **Every tap is local.** `src/store.ts` shows `server copy + outbox`. The network never blocks the screen.
- **Changes are safe to repeat.** Each one replaces a value by natural key (day, exercise, set number) and carries the time it was made. Retries cannot duplicate sets, and older changes cannot replace newer ones.
- **The phone decides what day it is.** A training day runs from 4 am to 4 am local time (`src/dates.ts`). The server never computes dates.
- **The plan lives in the database** (`templates`, `template_items`), including the weekday of each workout. There is no second copy in code.

## What to train today

Each weekday shows its own workout from the plan. Days without one are rest days. A lifting day missed earlier in the week is mentioned under the title and marked in the workout list. It never replaces the planned workout.

To change the routine, add a migration: set `weekday` to null on the old templates so past workouts keep their names, then insert new ones with `starts_on`. `tests/unit/routine.test.ts` lists the current routine line for line.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173, passcode 0000
npm test         # logic, migrations and sync against in-memory Postgres
npm run e2e      # iPhone and Android browsers
```

Local runs use an in-memory Postgres built from `supabase/migrations` and `dev/seed.sql`. They never touch production data.

Merging to `main` deploys. Apply new migrations to Supabase before merging.

## Good to know

- On a Mac, iPhone tests cannot click while the display sleeps. Run them with `caffeinate -d npm run e2e`.
- `workout_sets.weight_kg` holds **pounds**. Only `body_weight.weight_kg` is kilograms. The app calls the first one `lb`.
- Changing the shape of the state returned by `public.sync` needs a new version in the storage keys in `src/store.ts`.
- `template_items` is unique on `(template_id, position)`. Shift rows out of the way before reordering.
- The `backup` schema holds the workouts as they were before the 2026-12-29 cleanup of duplicate sets and wrong dates.
