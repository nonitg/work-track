const DAY_MS = 24 * 60 * 60 * 1000;
const ROLLOVER_HOUR = 4;

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parse(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function trainingDay(now: Date): string {
  const shifted = new Date(now);
  shifted.setHours(shifted.getHours() - ROLLOVER_HOUR);
  const month = String(shifted.getMonth() + 1).padStart(2, "0");
  return `${shifted.getFullYear()}-${month}-${String(shifted.getDate()).padStart(2, "0")}`;
}

export function addDays(iso: string, days: number): string {
  return new Date(parse(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / DAY_MS);
}

export function weekdayOf(iso: string): number {
  return parse(iso).getUTCDay() || 7;
}

export function weekdayName(weekday: number): string {
  return WEEKDAYS[weekday - 1]!;
}

export function weekOf(iso: string): string[] {
  const monday = addDays(iso, 1 - weekdayOf(iso));
  return WEEKDAYS.map((_, i) => addDays(monday, i));
}

export function shortDate(iso: string, today?: string): string {
  const date = parse(iso);
  const text = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
  return today && iso.slice(0, 4) !== today.slice(0, 4) ? `${text} ${iso.slice(0, 4)}` : text;
}

export function ago(iso: string, today: string): string {
  const days = daysBetween(iso, today);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30.4)} months ago`;
}
