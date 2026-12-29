import { beforeAll, expect, test } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { callSync, createDatabase } from "../../dev/database";

let db: PGlite;
beforeAll(async () => {
  db = await createDatabase();
});

const day = "2026-12-29";

test("saving the same sets twice never duplicates them", async () => {
  const op = { kind: "sets", date: day, template: 1, exercise: 1, sets: [[120, 8], [120, 8], [120, 7]] };
  await callSync(db, [op]);
  const { state, rejected } = await callSync(db, [op]);
  expect(rejected).toEqual([]);
  expect(state.days).toEqual([
    { date: day, template: 1, warmup: false, lifts: [{ exercise: 1, sets: [[120, 8], [120, 8], [120, 7]] }] },
  ]);
});

test("shrinking and clearing sets removes the extra rows", async () => {
  const shorter = await callSync(db, [{ kind: "sets", date: day, template: 1, exercise: 1, sets: [[125, 6]] }]);
  expect(shorter.state.days[0].lifts).toEqual([{ exercise: 1, sets: [[125, 6]] }]);
  const cleared = await callSync(db, [{ kind: "sets", date: day, template: 1, exercise: 1, sets: [] }]);
  expect(cleared.state.days[0].lifts).toEqual([]);
});

test("switching workout keeps one row per day", async () => {
  const { state } = await callSync(db, [{ kind: "workout", date: day, template: 3, warmup: true }]);
  expect(state.days).toEqual([{ date: day, template: 3, warmup: true, lifts: [] }]);
});

test("stores weight, protein, mobility and sport", async () => {
  const { state } = await callSync(db, [
    { kind: "weight", date: day, kg: 61.2 },
    { kind: "protein", date: day, grams: 60 },
    { kind: "protein", date: day, grams: 90 },
    { kind: "mobility", date: day, done: true },
    { kind: "cardio", date: day, type: "Badminton", minutes: 60 },
    { kind: "cardio", date: day, type: "Badminton", minutes: 75 },
    { kind: "cardio", date: day, type: "Ruck", minutes: 45 },
    { kind: "cardio", date: day, type: "Ruck", minutes: 0 },
  ]);
  expect(state.weights).toEqual([{ date: day, kg: 61.2 }]);
  expect(state.protein).toEqual([{ date: day, grams: 90 }]);
  expect(state.mobility).toEqual([day]);
  expect(state.cardio).toEqual([{ date: day, type: "Badminton", minutes: 75 }]);
});

test("one bad change is reported without losing the good ones", async () => {
  const { state, rejected } = await callSync(db, [
    { kind: "sets", date: day, template: 1, exercise: 999999, sets: [[1, 1]] },
    { kind: "weight", date: "2026-12-30", kg: 61.5 },
  ]);
  expect(rejected).toHaveLength(1);
  expect(rejected[0].index).toBe(0);
  expect(state.weights).toContainEqual({ date: "2026-12-30", kg: 61.5 });
});
