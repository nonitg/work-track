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
- **Changes are safe to repeat.** Each one replaces a value by natural key (day, exercise, set number), so retries cannot duplicate sets.
- **The phone decides what day it is.** A training day runs from 4 am to 4 am local time (`src/dates.ts`). The server never computes dates.
- **The plan lives in the database** (`templates`, `template_items`), including the weekday of each workout. There is no second copy in code.

## What to train today

`suggest()` in `src/training.ts`, first match wins:

1. The earliest main workout planned up to today and not done this week, unless it hits the same half of the body as yesterday
2. The accessory day, once its weekday has come
3. A later main workout from this week that does not repeat yesterday's half of the body
4. Whatever is still overdue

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

- `workout_sets.weight_kg` holds **pounds**. Only `body_weight.weight_kg` is kilograms. The app calls the first one `lb`.
- Changing the shape of the state returned by `public.sync` needs a new version in the storage keys in `src/store.ts`.
- `template_items` is unique on `(template_id, position)`. Shift rows out of the way before reordering.
- The `backup` schema holds the workouts as they were before the 2026-12-29 cleanup of duplicate sets and wrong dates.
