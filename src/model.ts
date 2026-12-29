export type Unit = "reps" | "sec" | "m";
export type Focus = "lower" | "upper" | "light";
export type SetEntry = [lb: number | null, reps: number | null];

export type Exercise = { id: number; name: string; category: string; unit: Unit; perSide: boolean };
export type PlanItem = {
  exercise: number;
  sets: number;
  min: number;
  max: number;
  note: string | null;
  superset: string | null;
};
export type Template = {
  id: number;
  name: string;
  weekday: number;
  focus: Focus;
  warmup: string | null;
  items: PlanItem[];
};
export type Lift = { exercise: number; sets: SetEntry[] };
export type Day = { date: string; template: number | null; warmup: boolean; lifts: Lift[] };
export type Cardio = { date: string; type: string; minutes: number };

export type State = {
  exercises: Exercise[];
  templates: Template[];
  days: Day[];
  weights: { date: string; kg: number }[];
  protein: { date: string; grams: number }[];
  mobility: string[];
  cardio: Cardio[];
};

export type Op =
  | { kind: "workout"; date: string; template: number | null; warmup: boolean }
  | { kind: "sets"; date: string; template: number | null; exercise: number; sets: SetEntry[] }
  | { kind: "weight"; date: string; kg: number }
  | { kind: "protein"; date: string; grams: number }
  | { kind: "mobility"; date: string; done: boolean }
  | { kind: "cardio"; date: string; type: string; minutes: number };

export function keyOf(op: Op): string {
  const detail = op.kind === "sets" ? op.exercise : op.kind === "cardio" ? op.type : "";
  return `${op.kind}/${op.date}/${detail}`;
}

function upsertByDate<T extends { date: string }>(rows: T[], row: T): T[] {
  return [...rows.filter((r) => r.date !== row.date), row].sort((a, b) => a.date.localeCompare(b.date));
}

function applySets(day: Day, exercise: number, sets: SetEntry[]): Day {
  const known = day.lifts.some((lift) => lift.exercise === exercise);
  const lifts = known
    ? day.lifts.map((lift) => (lift.exercise === exercise ? { exercise, sets } : lift))
    : [...day.lifts, { exercise, sets }];
  return { ...day, lifts: lifts.filter((lift) => lift.sets.length > 0) };
}

export function applyOp(state: State, op: Op): State {
  switch (op.kind) {
    case "workout": {
      const lifts = state.days.find((day) => day.date === op.date)?.lifts ?? [];
      const day = { date: op.date, template: op.template, warmup: op.warmup, lifts };
      return { ...state, days: upsertByDate(state.days, day) };
    }
    case "sets": {
      const existing = state.days.find((day) => day.date === op.date);
      const day = existing ?? { date: op.date, template: op.template, warmup: false, lifts: [] };
      return { ...state, days: upsertByDate(state.days, applySets(day, op.exercise, op.sets)) };
    }
    case "weight":
      return { ...state, weights: upsertByDate(state.weights, { date: op.date, kg: op.kg }) };
    case "protein":
      return { ...state, protein: upsertByDate(state.protein, { date: op.date, grams: op.grams }) };
    case "mobility": {
      const others = state.mobility.filter((date) => date !== op.date);
      return { ...state, mobility: op.done ? [...others, op.date].sort() : others };
    }
    case "cardio": {
      const others = state.cardio.filter((c) => c.date !== op.date || c.type !== op.type);
      const { date, type, minutes } = op;
      return { ...state, cardio: minutes > 0 ? [...others, { date, type, minutes }] : others };
    }
  }
}
