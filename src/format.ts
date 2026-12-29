import type { Exercise, PlanItem, SetEntry, Unit } from "./model";

const SUFFIX: Record<Unit, string> = { reps: "", sec: " s", min: " min", m: " m" };

export function formatNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function formatReps(reps: number, unit: Unit): string {
  return `${reps}${SUFFIX[unit]}`;
}

export function formatSet([lb, reps]: SetEntry, unit: Unit): string {
  if (reps == null) return "Done";
  const amount = formatReps(reps, unit);
  return lb ? `${formatNumber(lb)} × ${amount}` : bodyweight(amount, unit);
}

function bodyweight(amount: string, unit: Unit): string {
  return unit === "reps" ? `${amount} reps` : amount;
}

export function formatSets(sets: SetEntry[], unit: Unit): string {
  const first = sets[0];
  if (!first) return "";
  const sameLoad = sets.every(([lb]) => lb === first[0]);
  if (!sameLoad || first[1] == null) return sets.map((set) => formatSet(set, unit)).join(", ");
  const reps = sets.map((set) => set[1] ?? "–").join(", ") + SUFFIX[unit];
  return first[0] ? `${formatNumber(first[0])} × ${reps}` : bodyweight(reps, unit);
}

export function formatTarget(item: PlanItem, exercise: Exercise): string {
  const range = item.min === item.max ? `${item.min}` : `${item.min}–${item.max}`;
  const sets = exercise.unit === "min" ? "" : `${item.sets} × `;
  return `${sets}${range}${SUFFIX[exercise.unit]}${exercise.perSide ? " each side" : ""}`;
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
