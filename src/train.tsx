import { signal } from "@preact/signals";
import { useEffect, useRef, useState } from "preact/hooks";
import { DailyPanel, DailyRows, type Panel } from "./daily";
import { addDays, ago, shortDate, weekdayName, weekdayOf, weekOf } from "./dates";
import { ExercisePicker } from "./exercise-picker";
import { formatSet, formatSets, formatTarget, plural } from "./format";
import type { Day, SetEntry, State, Template } from "./model";
import { startRest } from "./rest";
import { clearDraft, SetSlab, useDraft } from "./set-slab";
import { Slab, type Tone } from "./slab";
import { commit, state, today } from "./store";
import {
  buildRows, describeDay, findDay, findTemplate, isDone, isRecord, isTrained, lastDone, missedLifting,
  nextExercise, plannedFor, plannedTemplates, prefill, sessionsOf, setCount, volumeOf, type Row,
} from "./training";

type Progress = { date: string; picked?: number | null; added: number[] };

const FREESTYLE = "Freestyle";
const LONG_NAME = 20;

const progress = signal<Progress>({ date: "", added: [] });

function progressOn(date: string): Progress {
  return progress.value.date === date ? progress.value : { date, added: [] };
}

function remember(date: string, change: Partial<Progress>) {
  progress.value = { ...progressOn(date), ...change };
}

export function dayTone(data: State, date: string): Tone | null {
  const day = findDay(data, date);
  if (day && isTrained(day)) return findTemplate(data, day.template)?.focus ?? "plain";
  return data.cardio.some((row) => row.date === date) ? "sport" : null;
}

function upcomingTone(data: State, date: string): Tone | null {
  if (date < today.value) return null;
  const day = findDay(data, date);
  return (day ? findTemplate(data, day.template) : plannedFor(data, date))?.focus ?? null;
}

function WeekStrip({ data, selected }: { data: State; selected: string }) {
  return (
    <nav class="week" aria-label="Week">
      {weekOf(selected).map((date) => {
        const done = dayTone(data, date);
        const upcoming = upcomingTone(data, date);
        const disc = done ? `disc plate-${done}` : upcoming ? `disc ring ring-${upcoming}` : "disc";
        const label = `${weekdayName(weekdayOf(date))} ${shortDate(date)}${done ? ", trained" : ""}`;
        const inner = (
          <>
            <span class="letter">{weekdayName(weekdayOf(date))[0]}</span>
            <span class={disc}>{Number(date.slice(8))}</span>
          </>
        );
        if (date > today.value) return <span key={date} class="weekday" aria-label={label}>{inner}</span>;
        return (
          <a
            key={date}
            class="weekday"
            href={date === today.value ? "#/" : `#/day/${date}`}
            aria-label={label}
            aria-current={date === selected ? "date" : undefined}
          >
            {inner}
          </a>
        );
      })}
    </nav>
  );
}

function subtitle(data: State, date: string, day: Day | undefined, template: Template | null, reason: string | null): string {
  if (day && isTrained(day)) {
    const volume = Math.round(volumeOf(day.lifts));
    return `${plural(setCount(day.lifts), "set")}${volume ? `, ${volume.toLocaleString("en")} lb lifted` : ""}`;
  }
  const last = template && lastDone(data, template, date);
  const history = last ? `Last done ${ago(last, date)}` : template ? "First time" : null;
  return [reason, history].filter(Boolean).join(". ");
}

function WorkoutChooser({ data, date, current, onPick }: {
  data: State;
  date: string;
  current: number | null | undefined;
  onPick: (template: number | null) => void;
}) {
  return (
    <div class="chooser" role="group" aria-label="Choose workout">
      {plannedTemplates(data).map((template) => {
        const last = lastDone(data, template, date);
        const missed = missedLifting(data, date).includes(template);
        return (
          <button key={template.id} class="line" aria-pressed={template.id === current} onClick={() => onPick(template.id)}>
            <span class={`disc plate-${template.focus}`} aria-hidden="true">{weekdayName(template.weekday).slice(0, 2)}</span>
            <span class="grow">{template.name}</span>
            <span class="value">{missed ? <b>Missed</b> : last ? ago(last, date) : "Not yet"}</span>
          </button>
        );
      })}
      <button class="line" aria-pressed={current === null} onClick={() => onPick(null)}>
        <span class="disc plate-plain" />
        <span class="grow">{FREESTYLE}</span>
        <span class="value">Pick as you go</span>
      </button>
    </div>
  );
}

function Warmup({ text, done, onToggle }: { text: string; done: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  const steps = text.split("\n").map((step) => step.trim()).filter(Boolean);
  return (
    <div class="lift">
      <div class="lift-head">
        <button class="lift-open" aria-expanded={open} onClick={() => setOpen(!open)}>
          <strong>Warm-up</strong>
          <span>{done ? "Done" : plural(steps.length, "step")}</span>
        </button>
        <button class="check-button" aria-pressed={done} aria-label="Warm-up done" onClick={() => { onToggle(); setOpen(false); }}>
          <span class={done ? "check on" : "check"} />
        </button>
      </div>
      {open && <ul class="steps">{steps.map((step) => <li key={step}>{step}</li>)}</ul>}
    </div>
  );
}

function Plates({ row }: { row: Row }) {
  const total = Math.max(row.item.sets, row.logged.length);
  return (
    <span class="plates" aria-label={`${row.logged.length} of ${row.item.sets} sets`} role="img">
      {Array.from({ length: total }, (_, i) => <i key={i} class={i < row.logged.length ? "on" : ""} />)}
    </span>
  );
}

function SetCells({ row, entry, selected, fresh, onSelect }: {
  row: Row;
  entry: SetEntry;
  selected: number;
  fresh: boolean;
  onSelect: (index: number | null) => void;
}) {
  const total = Math.max(row.item.sets, row.logged.length, selected + 1);
  return (
    <div class="cells">
      {Array.from({ length: total }, (_, i) => {
        const set = row.logged[i];
        const current = i === selected;
        const text = current && entry[0] != null ? formatSet(entry, row.exercise.unit) : set ? formatSet(set, row.exercise.unit) : `Set ${i + 1}`;
        const classes = ["cell", set && "on", current && "current", fresh && i === row.logged.length - 1 && "fresh"];
        return (
          <button
            key={i}
            class={classes.filter(Boolean).join(" ")}
            disabled={!set && !current}
            aria-label={set ? `Edit set ${i + 1}, ${text}` : `Set ${i + 1}`}
            onClick={() => onSelect(set ? i : null)}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

function useKeepInView(current: boolean, resuming: boolean) {
  const element = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  useEffect(() => {
    const behavior = settled.current ? "smooth" : "instant";
    if (current && (settled.current || resuming)) element.current?.scrollIntoView({ block: "nearest", behavior });
    settled.current = true;
  }, [current]);
  return element;
}

function LiftRow({ data, date, row, rows, active, current, resuming, onOpen, children }: {
  data: State;
  date: string;
  row: Row;
  rows: Row[];
  active: boolean;
  current: boolean;
  resuming: boolean;
  onOpen: () => void;
  children: preact.ComponentChildren;
}) {
  const { exercise, item, logged } = row;
  const element = useKeepInView(current, resuming);
  const sessions = sessionsOf(data, exercise.id, date);
  const last = sessions.at(-1);
  const partner = rows.find((other) => other !== row && item.superset && other.item.superset === item.superset);
  const position = rows.indexOf(row);
  const pairing = !partner ? "" : rows.indexOf(partner) > position ? " pair-first" : " pair-second";
  const record = isRecord(logged, sessions);
  const detail = logged.length
    ? formatSets(logged, exercise.unit)
    : [formatTarget(item, exercise), last && !active && `last ${formatSets(last.sets.slice(0, 1), exercise.unit)}`].filter(Boolean).join(", ");

  return (
    <div ref={element} class={`lift${active ? " active" : ""}${isDone(row) ? " done" : ""}${pairing}`}>
      <div class="lift-head">
        <button class="lift-open" aria-expanded={active} onClick={onOpen}>
          <strong>{exercise.name}</strong>
          <span>
            {detail}
            {record && <b class="record">Record</b>}
          </span>
        </button>
        {!active && <Plates row={row} />}
      </div>
      {active && (
        <div class="lift-body">
          {children}
          {last && (
            <a class="last" href={`#/lift/${exercise.id}`}>
              <span>Last time, {ago(last.date, date)}</span>
              <strong>{formatSets(last.sets, exercise.unit)}</strong>
            </a>
          )}
          {partner && <p>Superset with {partner.exercise.name.toLowerCase()}.</p>}
          {item.note && <p>{item.note}</p>}
        </div>
      )}
    </div>
  );
}

function SummarySlab({ data, date, name, day, tone, onUndo }: {
  data: State;
  date: string;
  name: string;
  day: Day;
  tone: Tone;
  onUndo: (() => void) | null;
}) {
  const records = day.lifts.filter((lift) => isRecord(lift.sets, sessionsOf(data, lift.exercise, date))).length;
  const volume = Math.round(volumeOf(day.lifts));
  return (
    <Slab tone={tone} label="Workout complete">
      <div class="summary">
        <div class="slab-head">
          <h2>{name} complete</h2>
          {onUndo && <button class="quiet" onClick={onUndo}>Undo</button>}
        </div>
        <dl>
          <div><dt>sets</dt><dd>{setCount(day.lifts)}</dd></div>
          <div><dt>lb lifted</dt><dd>{volume.toLocaleString("en")}</dd></div>
          {records > 0 && <div><dt>{records === 1 ? "record" : "records"}</dt><dd>{records}</dd></div>}
        </dl>
      </div>
    </Slab>
  );
}

function firstOpen(rows: Row[]): number | null {
  return rows.find((row) => !isDone(row))?.exercise.id ?? null;
}

function resumeAt(rows: Row[], day: Day | undefined, isToday: boolean): number | null {
  const last = rows.find((row) => row.exercise.id === day?.lifts.at(-1)?.exercise);
  if (last && !isToday) return null;
  return last?.planned ? nextExercise(rows, last.exercise.id) : firstOpen(rows);
}

export function Train({ date }: { date: string }) {
  const data = state.value!;
  const isToday = date === today.value;
  const day = findDay(data, date);
  const isOpen = isToday && !day;
  const template = isOpen ? plannedFor(data, date) : findTemplate(data, day?.template);
  const chosen = day ? day.template : template?.id;

  const { picked, added } = progressOn(date);
  const [editing, setEditing] = useState<number | null>(null);
  const [openedPanel, setPanel] = useState<Panel | null>();
  const [choosing, setChoosing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [freshLift, setFreshLift] = useState<number | null>(null);
  const [undo, setUndo] = useState<{ row: Row } | null>(null);

  const rows = buildRows(data, template, day, added);
  const activeId = picked === undefined ? resumeAt(rows, day, isToday) : picked;
  const active = rows.find((row) => row.exercise.id === activeId);
  const index = active ? editing ?? active.logged.length : 0;
  const last = active && sessionsOf(data, active.exercise.id, date).at(-1);
  const initial: SetEntry = !active ? [null, null] : active.logged[index] ?? prefill(active, last, index);
  const slot = `${date}/${activeId}/${index}/${editing}`;
  const [entry, setEntry] = useDraft(slot, initial);

  const wantsSport = template?.focus === "sport" && !data.cardio.some((row) => row.date === date);
  const panel = openedPanel === undefined && wantsSport ? "sport" : openedPanel;
  const tone: Tone = template?.focus ?? "plain";
  const name = template?.name ?? (day ? FREESTYLE : "Rest day");
  const mustChoose = !day && !template;
  const plan = template?.id ?? null;

  function open(id: number | null) {
    remember(date, { picked: id });
    setEditing(null);
    setPanel(null);
  }

  function saveSets(row: Row, sets: SetEntry[]) {
    commit({ kind: "sets", date, template: plan, exercise: row.exercise.id, sets });
    if (editing != null) clearDraft();
    setEditing(null);
    setUndo({ row });
  }

  function undoLast(row: Row) {
    saveSets(row, row.logged);
    setUndo(null);
    open(row.exercise.id);
  }

  function log(row: Row, count: number) {
    if (editing != null) {
      saveSets(row, row.logged.map((set, i) => (i === editing ? entry : set)));
      return;
    }
    saveSets(row, [...row.logged, ...Array.from({ length: count }, () => entry)]);
    if (isToday) startRest();
    setFreshLift(row.exercise.id);
    const after = buildRows(state.value!, template, findDay(state.value!, date), added);
    remember(date, { picked: nextExercise(after, row.exercise.id) });
  }

  function choose(id: number | null) {
    commit({ kind: "workout", date, template: id, warmup: day?.warmup ?? false });
    setChoosing(false);
    setEditing(null);
    setPanel(undefined);
    const planned = buildRows(state.value!, findTemplate(state.value!, id), findDay(state.value!, date)).filter((row) => row.planned);
    remember(date, { picked: firstOpen(planned) ?? undefined });
  }

  function add(id: number) {
    if (!rows.some((row) => row.exercise.id === id)) remember(date, { added: [...added, id] });
    setAdding(false);
    open(id);
  }

  return (
    <>
      <main class={`tone-${tone}`}>
        <WeekStrip data={data} selected={date} />
        <div class="heading">
          {!isToday && <p class="past">{weekdayName(weekdayOf(date))} {shortDate(date, today.value)}</p>}
          <h1 class={name.length > LONG_NAME ? "title small" : "title"}>{name}</h1>
          {!mustChoose && (
            <button class="button" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
              {choosing ? "Close" : "Change"}
            </button>
          )}
          <p>{subtitle(data, date, day, template, isOpen ? describeDay(data, date) : null)}</p>
          {template?.note && <p>{template.note}</p>}
        </div>
        {(choosing || mustChoose) && <WorkoutChooser data={data} date={date} current={chosen} onPick={choose} />}

        <section class="lifts" aria-label="Exercises">
          {template?.warmup && (
            <Warmup
              text={template.warmup}
              done={day?.warmup ?? false}
              onToggle={() => commit({ kind: "workout", date, template: plan, warmup: !day?.warmup })}
            />
          )}
          {rows.map((row) => {
            const isActive = row === active && !panel;
            return (
              <LiftRow
                key={row.exercise.id}
                data={data}
                date={date}
                row={row}
                rows={rows}
                active={isActive}
                current={row === active}
                resuming={isToday && !!day && isTrained(day)}
                onOpen={() => open(isActive ? null : row.exercise.id)}
              >
                <SetCells row={row} entry={entry} selected={index} fresh={freshLift === row.exercise.id} onSelect={setEditing} />
              </LiftRow>
            );
          })}
          <button class="line add" onClick={() => setAdding(true)}>Add exercise</button>
        </section>

        <DailyRows data={data} date={date} isToday={isToday} onOpen={setPanel} />
        {!isToday && <a class="button wide" href={date === addDays(today.value, -1) ? "#/" : "#/progress"}>
          {date === addDays(today.value, -1) ? "Back to today" : "Back to progress"}
        </a>}
      </main>

      {adding && (
        <ExercisePicker data={data} present={rows.map((row) => row.exercise.id)} onPick={add} onClose={() => setAdding(false)} />
      )}

      {choosing ? null : panel ? (
        <DailyPanel panel={panel} data={data} date={date} onClose={() => setPanel(null)} />
      ) : active ? (
        <SetSlab
          key={slot}
          row={active}
          tone={tone}
          index={index}
          editing={editing != null}
          entry={entry}
          onDraft={setEntry}
          onLog={(count) => log(active, count)}
          onDelete={() => saveSets(active, active.logged.filter((_, i) => i !== editing))}
          onCancel={() => { setEntry(initial); setEditing(null); }}
          onUndo={undo && (() => undoLast(undo.row))}
        />
      ) : (
        isToday && day && isTrained(day) && rows.every(isDone) && (
          <SummarySlab data={data} date={date} name={name} day={day} tone={tone} onUndo={undo && (() => undoLast(undo.row))} />
        )
      )}
    </>
  );
}
