import { expect, test } from "vitest";
import { ago, trainingDay, weekOf } from "../../src/dates";
import { formatSets } from "../../src/format";
import { applyOp, type Day, type State, type Template } from "../../src/model";
import { matchesSearch } from "../../src/search";
import { buildRows, describeDay, isRecord, nextExercise, plannedFor, prefill } from "../../src/training";

const item = (exercise: number, superset: string | null = null) => ({
  exercise, sets: 2, min: 8, max: 12, note: null, superset,
});
const template = (id: number, name: string, weekday: number, focus: Template["focus"]): Template => ({
  id, name, weekday, focus, startsOn: "2026-01-01", warmup: null, note: null, items: [item(id * 10, "A"), item(id * 10 + 1, "A"), item(id * 10 + 2)],
});
const templates = [
  template(1, "Full A", 1, "full"),
  template(2, "Cardio", 2, "light"),
  template(3, "Full B", 3, "full"),
  template(4, "Upper", 5, "upper"),
  template(5, "Sport", 6, "sport"),
];
const exercises = templates
  .flatMap((t) => t.items)
  .map(({ exercise }) => ({ id: exercise, name: `E${exercise}`, category: "x", unit: "reps" as const, perSide: false, bodyweight: false }));
const trained = (date: string, id: number): Day => ({
  date, template: id, warmup: false, lifts: [{ exercise: id * 10, sets: [[100, 8]] }],
});
const stateWith = (days: Day[]): State => ({
  exercises, templates, days, weights: [], protein: [], cardio: [],
});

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

test("every weekday shows its own workout, with rest on Thursday and Sunday", () => {
  const state = stateWith([]);
  expect(weekOf("2026-08-24").map((date) => plannedFor(state, date)?.name ?? "Rest")).toEqual([
    "Full A", "Cardio", "Full B", "Rest", "Upper", "Sport", "Rest",
  ]);
});

test("a missed lifting day is mentioned until it is done", () => {
  const monday = trained("2026-08-24", 1);
  expect(describeDay(stateWith([monday]), "2026-08-25")).toBe("Planned for today");
  expect(describeDay(stateWith([]), "2026-08-25")).toBe("Planned for today. Missed Full A on Monday");
  expect(describeDay(stateWith([monday]), "2026-08-27")).toBe("Next is Upper on Friday. Missed Full B on Wednesday");
  expect(describeDay(stateWith([monday, trained("2026-08-26", 3)]), "2026-08-27")).toBe("Next is Upper on Friday");
  expect(describeDay(stateWith([]), "2026-08-24")).toBe("Planned for today");
});

test("days before a routine began are not missed", () => {
  const started = { ...stateWith([]), templates: templates.map((t) => ({ ...t, startsOn: "2026-08-25" })) };
  expect(describeDay(started, "2026-08-25")).toBe("Planned for today");
});

test("exercise search forgives spacing and gym shorthand", () => {
  expect(matchesSearch("Pull-ups", "pullup")).toBe(true);
  expect(matchesSearch("Assisted pull-up", "pull up")).toBe(true);
  expect(matchesSearch("Romanian deadlift", "rdl")).toBe(true);
  expect(matchesSearch("Incline dumbbell press", "db press")).toBe(true);
  expect(matchesSearch("Leg press", "row")).toBe(false);
});

test("prefill repeats last session, then follows what was just lifted", () => {
  const row = buildRows(stateWith([]), templates[0]!, undefined)[0]!;
  const last = { date: "2026-08-24", sets: [[100, 8], [100, 7]] as [number, number][] };
  expect(prefill(row, undefined, 0)).toEqual([null, 8]);
  expect(prefill({ ...row, exercise: { ...row.exercise, bodyweight: true } }, undefined, 0)).toEqual([0, 8]);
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
  expect(log(11, [[30, 10]])).toBe(10);
  expect(log(10, [[50, 10], [50, 10]])).toBe(11);
  expect(log(11, [[30, 10], [30, 10]])).toBe(12);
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
