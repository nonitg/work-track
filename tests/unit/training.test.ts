import { expect, test } from "vitest";
import { ago, trainingDay, weekOf } from "../../src/dates";
import { formatSets } from "../../src/format";
import { applyOp, type Day, type State, type Template } from "../../src/model";
import { buildRows, isRecord, nextExercise, prefill, suggest } from "../../src/training";

const item = (exercise: number, superset: string | null = null) => ({
  exercise, sets: 2, min: 8, max: 12, note: null, superset,
});
const template = (id: number, name: string, weekday: number, focus: Template["focus"]): Template => ({
  id, name, weekday, focus, warmup: null, items: [item(id * 10, "A"), item(id * 10 + 1, "A"), item(id * 10 + 2)],
});
const templates = [
  template(1, "Lower A", 1, "lower"),
  template(2, "Upper A", 2, "upper"),
  template(5, "Accessory", 3, "light"),
  template(3, "Lower B", 4, "lower"),
  template(4, "Upper B", 5, "upper"),
];
const exercises = templates
  .flatMap((t) => t.items)
  .map(({ exercise }) => ({ id: exercise, name: `E${exercise}`, category: "x", unit: "reps" as const, perSide: false }));
const trained = (date: string, id: number): Day => ({
  date, template: id, warmup: false, lifts: [{ exercise: id * 10, sets: [[100, 8]] }],
});
const stateWith = (days: Day[]): State => ({
  exercises, templates, days, weights: [], protein: [], mobility: [], cardio: [],
});
const suggested = (days: Day[], date: string) => suggest(stateWith(days), date).template?.name ?? null;

test("an evening session belongs to that day, and past midnight still counts", () => {
  expect(trainingDay(new Date(2026, 7, 24, 22, 2))).toBe("2026-08-24");
  expect(trainingDay(new Date(2026, 7, 25, 1, 30))).toBe("2026-08-24");
  expect(trainingDay(new Date(2026, 7, 25, 6, 0))).toBe("2026-08-25");
});

test("weeks start on Monday", () => {
  expect(weekOf("2026-12-29")).toEqual([
    "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
  ]);
  expect(ago("2026-12-28", "2026-12-29")).toBe("yesterday");
});

test("a week done on schedule suggests exactly the planned day", () => {
  const week: [string, number, string][] = [
    ["2026-08-24", 1, "Lower A"],
    ["2026-08-25", 2, "Upper A"],
    ["2026-08-26", 5, "Accessory"],
    ["2026-08-27", 3, "Lower B"],
    ["2026-08-28", 4, "Upper B"],
  ];
  const days: Day[] = [];
  for (const [date, id, name] of week) {
    expect(suggested(days, date)).toBe(name);
    days.push(trained(date, id));
  }
  expect(suggested(days, "2026-08-29")).toBeNull();
  expect(suggested(days, "2026-08-31")).toBe("Lower A");
});

test("a missed main lift comes first, and the light day gives way", () => {
  expect(suggest(stateWith([trained("2026-12-28", 5)]), "2026-12-29")).toMatchObject({
    template: { name: "Lower A" },
    reason: "Missed on Monday",
  });
  expect(suggested([trained("2026-08-24", 1)], "2026-08-26")).toBe("Upper A");
});

test("never suggests legs the day after legs", () => {
  expect(suggested([trained("2026-08-25", 2), trained("2026-08-26", 1)], "2026-08-27")).toBe("Accessory");
  expect(suggested([trained("2026-08-26", 1)], "2026-08-27")).toBe("Upper A");
});

test("prefill repeats last session, then follows what was just lifted", () => {
  const row = buildRows(stateWith([]), templates[0]!, undefined)[0]!;
  const last = { date: "2026-08-24", sets: [[100, 8], [100, 7]] as [number, number][] };
  expect(prefill(row, undefined, 0)).toEqual([null, 8]);
  expect(prefill(row, last, 0)).toEqual([100, 8]);
  expect(prefill({ ...row, logged: [[100, 8]] }, last, 1)).toEqual([100, 7]);
  expect(prefill({ ...row, logged: [[105, 8]] }, last, 1)).toEqual([105, 8]);
});

test("supersets alternate, then move on, then finish", () => {
  let state = stateWith([]);
  const log = (exercise: number, sets: [number, number][]) => {
    state = applyOp(state, { kind: "sets", date: "2026-08-24", template: 1, exercise, sets });
    return nextExercise(buildRows(state, templates[0]!, state.days[0]), exercise);
  };
  expect(log(10, [[50, 10]])).toBe(11);
  expect(log(11, [[30, 10]])).toBe(11);
  expect(log(11, [[30, 10], [30, 10]])).toBe(10);
  expect(log(10, [[50, 10], [50, 10]])).toBe(12);
  expect(log(12, [[20, 10], [20, 10]])).toBeNull();
});

test("extra exercises stay visible after switching workout", () => {
  const state = applyOp(stateWith([trained("2026-08-24", 1)]), {
    kind: "workout", date: "2026-08-24", template: 2, warmup: false,
  });
  const rows = buildRows(state, templates[1]!, state.days[0]);
  expect(rows.map((row) => [row.exercise.id, row.planned])).toEqual([[20, true], [21, true], [22, true], [10, false]]);
});

test("records need a comparable earlier session", () => {
  const earlier = [{ date: "2026-08-24", sets: [[100, 8]] as [number, number][] }];
  expect(isRecord([[105, 8]], earlier)).toBe(true);
  expect(isRecord([[100, 8]], earlier)).toBe(false);
  expect(isRecord([[105, 8]], [])).toBe(false);
  expect(isRecord([[0, 20]], earlier)).toBe(false);
});

test("sets read compactly", () => {
  expect(formatSets([[75, 10], [75, 10], [75, 9]], "reps")).toBe("75 × 10, 10, 9");
  expect(formatSets([[40, 12], [20, 6]], "reps")).toBe("40 × 12, 20 × 6");
  expect(formatSets([[0, 14], [0, 12]], "reps")).toBe("14, 12 reps");
  expect(formatSets([[0, 45], [0, 40]], "sec")).toBe("45, 40 s");
  expect(formatSets([[null, null], [null, null]], "reps")).toBe("Done, Done");
});
