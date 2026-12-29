import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { LineChart, Sparkline, type Point } from "./chart";
import { addDays, shortDate, weekOf } from "./dates";
import { formatNumber, formatSet, plural } from "./format";
import type { State } from "./model";
import { signOut, state, today } from "./store";
import { dayTone } from "./train";
import { bestSet, findTemplate, isTrained, sessionsOf, setCount, strength } from "./training";

const WEEKS = 18;
const RECENT_DAYS = 28;
const SHORT_LIST = 6;
const LEGEND = [
  { tone: "full", label: "Full" },
  { tone: "upper", label: "Upper" },
  { tone: "light", label: "Light" },
  { tone: "sport", label: "Sport" },
] as const;

export function strengthPoints(data: State, exercise: number): Point[] {
  return sessionsOf(data, exercise).map(({ date, sets }) => ({ date, value: Math.round(strength(bestSet(sets)!)) }));
}

function monthLabels(weeks: string[][]): string[] {
  const months = weeks.map((week) => shortDate(week[0]!).split(" ")[1]!);
  return months.map((month, i) => {
    const starts = month !== months[i - 1];
    const hasRoom = months[i + 1] === month && months[i + 2] === month;
    return starts && hasRoom ? month : "";
  });
}

function ShortList({ title, empty, children }: { title: string; empty: string; children: ComponentChildren[] }) {
  const [all, setAll] = useState(false);
  return (
    <section>
      <h2>{title}</h2>
      {children.length ? children.slice(0, all ? undefined : SHORT_LIST) : <p>{empty}</p>}
      {children.length > SHORT_LIST && (
        <button class="button wide" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${children.length}`}
        </button>
      )}
    </section>
  );
}

function Calendar({ data }: { data: State }) {
  const end = weekOf(today.value)[0]!;
  const weeks = Array.from({ length: WEEKS }, (_, i) => weekOf(addDays(end, (i - WEEKS + 1) * 7)));
  const recent = Array.from({ length: RECENT_DAYS }, (_, i) => dayTone(data, addDays(today.value, -i)));
  return (
    <section>
      <div class="calendar" style={{ gridTemplateColumns: `repeat(${WEEKS}, 1fr)` }}>
        {monthLabels(weeks).map((label, i) => <span key={i} class="month">{label}</span>)}
        {Array.from({ length: 7 }, (_, row) =>
          weeks.map((week) => {
            const date = week[row]!;
            if (date > today.value) return <span key={date} />;
            const tone = dayTone(data, date);
            return (
              <a
                key={date}
                href={date === today.value ? "#/" : `#/day/${date}`}
                class={`square ${tone ? `plate-${tone}` : ""} ${date === today.value ? "now" : ""}`}
                aria-label={`${shortDate(date)}${tone ? `, ${tone}` : ", rest"}`}
              />
            );
          }),
        )}
      </div>
      <p class="legend-title">Days trained in the last 4 weeks</p>
      <ul class="legend">
        {LEGEND.map(({ tone, label }) => (
          <li key={tone}>
            <i class={`square plate-${tone}`} />
            <strong>{recent.filter((value) => value === tone).length}</strong> {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sessions({ data }: { data: State }) {
  const days = data.days.filter(isTrained).reverse();
  return (
    <ShortList title="Workouts" empty="Log your first set on the Train tab and it shows up here.">
      {days.map((day) => (
        <a key={day.date} class="line" href={day.date === today.value ? "#/" : `#/day/${day.date}`}>
          <i class={`square plate-${dayTone(data, day.date)}`} />
          <span class="grow">{findTemplate(data, day.template)?.name ?? "Freestyle"}</span>
          <span class="value">{plural(setCount(day.lifts), "set")}</span>
          <span class="value date">{shortDate(day.date, today.value)}</span>
        </a>
      ))}
    </ShortList>
  );
}

function Lifts({ data }: { data: State }) {
  const lifts = data.exercises
    .map((exercise) => ({ exercise, sessions: sessionsOf(data, exercise.id) }))
    .filter(({ sessions }) => sessions.length)
    .sort((a, b) => b.sessions.length - a.sessions.length);
  return (
    <ShortList title="Lifts" empty="Each lift gets its own chart after its first session.">
      {lifts.map(({ exercise, sessions }) => (
        <a key={exercise.id} class="line" href={`#/lift/${exercise.id}`}>
          <span class="grow">
            {exercise.name}
            <small>Best {formatSet(bestSet(sessions.flatMap((session) => session.sets))!, exercise.unit)}</small>
          </span>
          <Sparkline points={strengthPoints(data, exercise.id)} />
        </a>
      ))}
    </ShortList>
  );
}

function BodyWeight({ data }: { data: State }) {
  const points = data.weights.map(({ date, kg }) => ({ date, value: Number(formatNumber(kg)) }));
  if (!points.length) return null;
  return (
    <section>
      <h2>Body weight</h2>
      <LineChart points={points} unit="kg" label="Body weight over time" />
    </section>
  );
}

function SignOut() {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section>
      <button class="button wide" onClick={async () => setProblem(await signOut())}>Sign out</button>
      {problem && <p role="alert">{problem}</p>}
    </section>
  );
}

export function ProgressScreen() {
  const data = state.value!;
  return (
    <main>
      <Calendar data={data} />
      <Sessions data={data} />
      <Lifts data={data} />
      <BodyWeight data={data} />
      <SignOut />
    </main>
  );
}
