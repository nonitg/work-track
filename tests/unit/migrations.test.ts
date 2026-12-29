import { expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { callSync, createDatabase } from "../../dev/database";

const LOCAL_FIRST = "20261229220000_local_first_sync.sql";

test("replays every migration and returns the weekly plan", async () => {
  const db = await createDatabase();
  const { state } = await callSync(db, []);
  expect(state.templates.map((t: any) => [t.weekday, t.name, t.focus, t.items.length])).toEqual([
    [1, "Lower A", "lower", 7],
    [2, "Upper A", "upper", 6],
    [3, "Accessory", "light", 9],
    [4, "Lower B", "lower", 8],
    [5, "Upper B", "upper", 7],
  ]);
  const accessory = state.templates[2];
  expect(accessory.items.map((i: any) => i.superset)).toEqual(["A", "A", "B", "B", "C", "C", null, "D", "D"]);
  expect(JSON.stringify(accessory)).not.toMatch(/Superset [A-E]/);
});

test("cleanup drops half-typed duplicates, fixes UTC dates, and keeps a backup", async () => {
  const db = await createDatabase({ until: LOCAL_FIRST });
  await db.exec(`
    insert into workouts (id, date, template_id, created_at) values
      (901, '2026-08-25', 1, '2026-08-25 00:05+00'),
      (902, '2026-08-26', 2, '2026-08-26 20:15+00'),
      (903, '2026-08-19', 4, '2026-08-19 00:31+00');
    insert into workout_sets (workout_id, exercise_id, set_number, weight_kg, reps, created_at) values
      (901, 1, 1, null, 12, '2026-08-25 05:25+00'),
      (901, 1, 1, 65, 12, '2026-08-25 05:25+00'),
      (901, 1, 2, 65, 1, '2026-08-25 05:25+00'),
      (901, 1, 2, 65, 12, '2026-08-25 05:25+00'),
      (902, 17, 1, 70, 8, '2026-08-26 20:48+00'),
      (903, 20, 1, 55, 5, '2026-08-19 20:33+00');
  `);
  await db.exec(await readFile(`supabase/migrations/${LOCAL_FIRST}`, "utf8"));
  const { state } = await callSync(db, []);
  expect(state.days).toEqual([
    { date: "2026-08-19", template: 4, warmup: false, lifts: [{ exercise: 20, sets: [[55, 5]] }] },
    { date: "2026-08-24", template: 1, warmup: false, lifts: [{ exercise: 1, sets: [[65, 12], [65, 12]] }] },
    { date: "2026-08-26", template: 2, warmup: false, lifts: [{ exercise: 17, sets: [[70, 8]] }] },
  ]);
  const backup = await db.query<{ n: number }>("select count(*)::int as n from backup.workout_sets_20261229");
  expect(backup.rows[0]!.n).toBe(6);
});
