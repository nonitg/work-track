import { addDays, weekdayName, weekdayOf, weekOf } from "./dates";
import type { Day, Exercise, Lift, PlanItem, PlannedTemplate, SetEntry, State, Template } from "./model";

export type Suggestion = { template: Template | null; reason: string };
export type Row = { exercise: Exercise; item: PlanItem; logged: SetEntry[]; planned: boolean };
export type Session = { date: string; sets: SetEntry[] };

const UNCOUNTED = ["power", "cardio", "mobility"];
const DEFAULT_ITEM = { sets: 3, min: 8, max: 12, note: null, superset: null };

export function isTrained(day: Day): boolean {
  return day.lifts.length > 0;
}

export function findDay(state: State, date: string): Day | undefined {
  return state.days.find((day) => day.date === date);
}

export function findTemplate(state: State, id: number | null | undefined): Template | null {
  return state.templates.find((template) => template.id === id) ?? null;
}

export function plannedTemplates(state: State): PlannedTemplate[] {
  return state.templates.filter((template): template is PlannedTemplate => template.weekday != null);
}

export function lastDone(state: State, template: Template, before: string): string | null {
  const dates = template.focus === "sport"
    ? state.cardio.map((row) => row.date)
    : state.days.filter((day) => day.template === template.id && isTrained(day)).map((day) => day.date);
  return dates.filter((date) => date < before).sort().at(-1) ?? null;
}

function isHard(template: Template | null): boolean {
  return !!template && template.focus !== "light" && template.focus !== "sport";
}

export function suggest(state: State, date: string): Suggestion {
  const week = weekOf(date);
  const yesterday = findDay(state, addDays(date, -1));
  const recovering = !!yesterday && isTrained(yesterday) && isHard(findTemplate(state, yesterday.template));
  const plannedOn = (template: PlannedTemplate) => week[template.weekday - 1]!;
  const isPlannedToday = (template: PlannedTemplate) => plannedOn(template) === date;

  const due = plannedTemplates(state).filter((template) => {
    const last = lastDone(state, template, date);
    const isDue = plannedOn(template) <= date && plannedOn(template) >= template.startsOn;
    return isDue && !(last && last >= week[0]!);
  });
  const hard = due.filter(isHard);
  const easy = due.filter((template) => !isHard(template));

  const pick = (recovering ? undefined : hard[0])
    ?? easy.find(isPlannedToday) ?? easy[0] ?? hard.find(isPlannedToday) ?? null;
  return { template: pick, reason: pick ? explain(pick, weekdayOf(date)) : nextUp(state, weekdayOf(date)) };
}

function explain(template: PlannedTemplate, today: number): string {
  const day = weekdayName(template.weekday);
  if (template.weekday === today) return "Planned for today";
  return isHard(template) ? `Missed on ${day}` : `Left from ${day}`;
}

function nextUp(state: State, today: number): string {
  const planned = plannedTemplates(state);
  const next = planned.find((template) => template.weekday > today) ?? planned[0];
  return next ? `Next is ${next.name} on ${weekdayName(next.weekday)}` : "Nothing planned";
}

export function buildRows(state: State, template: Template | null, day: Day | undefined, added: number[] = []): Row[] {
  const byId = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
  const logged = new Map((day?.lifts ?? []).map((lift) => [lift.exercise, lift.sets]));
  const planned = (template?.items ?? []).map((item) => ({ item, planned: true }));
  const plannedIds = new Set(planned.map(({ item }) => item.exercise));
  const extras = [...new Set([...logged.keys(), ...added])]
    .filter((id) => !plannedIds.has(id))
    .map((exercise) => ({ item: extraItem(state, exercise), planned: false }));
  return [...planned, ...extras].flatMap(({ item, planned }) => {
    const exercise = byId.get(item.exercise);
    return exercise ? [{ exercise, item, planned, logged: logged.get(exercise.id) ?? [] }] : [];
  });
}

export function extraItem(state: State, exercise: number): PlanItem {
  const known = state.templates.flatMap((template) => template.items).find((item) => item.exercise === exercise);
  return known ? { ...known, superset: null } : { ...DEFAULT_ITEM, exercise };
}

export function isDone(row: Row): boolean {
  return row.logged.length >= row.item.sets;
}

export function sessionsOf(state: State, exercise: number, before?: string): Session[] {
  return state.days.flatMap((day) => {
    if (before && day.date >= before) return [];
    const sets = day.lifts.find((lift) => lift.exercise === exercise)?.sets.filter(([, reps]) => reps != null);
    return sets?.length ? [{ date: day.date, sets }] : [];
  });
}

function sameSet(a: SetEntry | undefined, b: SetEntry): boolean {
  return !!a && a[0] === b[0] && a[1] === b[1];
}

export function prefill(row: Row, last: Session | undefined, index: number): SetEntry {
  const before = row.logged[index - 1];
  const fallback: SetEntry = [row.exercise.bodyweight ? 0 : null, row.item.min];
  if (!before) return last?.sets[0] ?? fallback;
  const followsLast = sameSet(last?.sets[index - 1], before);
  return (followsLast && last?.sets[index]) || before;
}

export function nextExercise(rows: Row[], currentId: number): number | null {
  const index = rows.findIndex((row) => row.exercise.id === currentId);
  const current = rows[index];
  if (!current) return null;
  const partner = rows.find(
    (row) => row !== current && row.item.superset && row.item.superset === current.item.superset,
  );
  if (partner && !isDone(partner) && partner.logged.length < current.logged.length) return partner.exercise.id;
  if (!isDone(current)) return currentId;
  if (partner && !isDone(partner)) return partner.exercise.id;
  const following = [...rows.slice(index + 1), ...rows.slice(0, index)];
  return following.find((row) => !isDone(row))?.exercise.id ?? null;
}

export function strength([lb, reps]: SetEntry): number {
  if (!reps) return 0;
  return lb ? lb * (1 + reps / 30) : reps;
}

export function bestSet(sets: SetEntry[]): SetEntry | null {
  const loaded = sets.filter(([lb]) => lb);
  const pool = loaded.length ? loaded : sets;
  return pool.reduce<SetEntry | null>((best, set) => (!best || strength(set) > strength(best) ? set : best), null);
}

export function isRecord(sets: SetEntry[], earlier: Session[]): boolean {
  const today = bestSet(sets);
  const previous = bestSet(earlier.flatMap((session) => session.sets));
  if (!today || !previous || !today[0] !== !previous[0]) return false;
  return strength(today) > strength(previous);
}

export function volumeOf(lifts: Lift[]): number {
  return lifts.flatMap((lift) => lift.sets).reduce((sum, [lb, reps]) => sum + (lb ?? 0) * (reps ?? 0), 0);
}

export function plannedSets(rows: Row[]): number {
  return rows
    .filter((row) => !UNCOUNTED.includes(row.exercise.category))
    .reduce((sum, row) => sum + row.item.sets, 0);
}

export function setCount(lifts: Lift[]): number {
  return lifts.reduce((sum, lift) => sum + lift.sets.length, 0);
}
