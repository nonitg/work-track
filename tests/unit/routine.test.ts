import { beforeAll, expect, test } from "vitest";
import { callSync, createDatabase } from "../../dev/database";
import { weekdayName } from "../../src/dates";
import { formatTarget } from "../../src/format";
import type { State } from "../../src/model";
import { buildRows, plannedSets, plannedTemplates } from "../../src/training";

let state: State;
beforeAll(async () => {
  state = (await callSync(await createDatabase(), [])).state;
});

const ROUTINE = `
Monday, Full Body A, 18 sets
Broad jumps 2 × 3
Barbell bench press 3 × 6–8
Leg press 3 × 8–12
Pull-ups 3 × 4–8
Seated leg curl 2 × 10–15
Standing calf raise 2 × 10–15
Cable lateral raise 2 × 12–20
Reverse pec deck 3 × 12–20

Tuesday, Cardio, core, mobility and forearms, 10 sets
Incline treadmill walk or cycling 30 min
Knee-to-wall ankle mobility 2 × 8 each side
Tibialis raises 2 × 15–25
Bird dogs 2 × 8 each side
Side plank 2 × 30–45 s each side
Machine abdominal crunch 2 × 10–15
Wrist curls 1 × 15–20
Reverse wrist curls 1 × 15–20

Wednesday, Full Body B, 14 sets
Lateral bounds 2 × 3 each side
Supported split squat 2 × 8–12 each side
Chest-supported machine row 2 × 8–12
Light paused bench press 2 × 8–10
Glute-drive machine 2 × 8–12
Seated calf raise 2 × 12–20
Preacher curl 2 × 8–12
Rope triceps pressdown 2 × 10–15

Friday, Upper-body emphasis, 18 sets
Incline dumbbell press 3 × 8–12
Seated cable row 3 × 8–12
Lat pulldown 2 × 8–12
Machine shoulder press 2 × 8–12
Seated leg curl 2 × 10–15
Cable lateral raise 2 × 12–20
Hammer curl 2 × 10–15
Overhead cable triceps extension 2 × 10–15

Saturday, Athleticism, 0 sets
`.trim();

test("the plan is the routine, line for line", () => {
  const written = plannedTemplates(state).map((template) => {
    const rows = buildRows(state, template, undefined);
    const heading = `${weekdayName(template.weekday)}, ${template.name}, ${plannedSets(rows)} sets`;
    return [heading, ...rows.map(({ exercise, item }) => `${exercise.name} ${formatTarget(item, exercise)}`)].join("\n");
  });
  expect(written.join("\n\n")).toBe(ROUTINE);
});

test("earlier workouts keep their names and exercises", () => {
  const retired = state.templates.filter((template) => template.weekday == null);
  expect(retired.map((template) => [template.name, template.items.length])).toEqual([
    ["Lower A", 7], ["Upper A", 6], ["Lower B", 8], ["Upper B", 7], ["Accessory", 9],
  ]);
});
