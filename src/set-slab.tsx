import { useState } from "preact/hooks";
import { formatNumber } from "./format";
import type { SetEntry } from "./model";
import { RestClock } from "./rest";
import { Fields, Slab, type Field, type Tone } from "./slab";
import type { Row } from "./training";

const LIGHT_LOAD = 40;
const UNIT_LABEL = { reps: "reps", sec: "sec", min: "min", m: "m" };
const UNIT_NAME = { reps: "reps", sec: "seconds", min: "minutes", m: "metres" };
const UNIT_STEP = { reps: 1, sec: 5, min: 5, m: 5 };

function fieldsFor(row: Row, [lb, reps]: SetEntry): Field[] {
  const { unit, perSide } = row.exercise;
  const amount: Field = {
    id: "amount",
    label: UNIT_NAME[unit],
    value: reps,
    display: String(reps ?? "–"),
    unit: UNIT_LABEL[unit] + (perSide ? " / side" : ""),
    step: UNIT_STEP[unit],
    whole: true,
  };
  if (unit === "sec" || unit === "min") return [amount];
  const load: Field = {
    id: "load",
    label: "weight",
    value: lb,
    display: lb == null ? "–" : lb === 0 ? "BW" : formatNumber(lb),
    unit: lb === 0 ? "bodyweight" : "lb",
    step: (lb ?? 0) < LIGHT_LOAD ? 2.5 : 5,
    shortcut: { label: "Bodyweight", value: 0 },
  };
  return [load, amount];
}

export function SetSlab({ row, tone, index, editing, entry, onDraft, onLog, onDelete, onCancel, onUndo }: {
  row: Row;
  tone: Tone;
  index: number;
  editing: boolean;
  entry: SetEntry;
  onDraft: (entry: SetEntry) => void;
  onLog: (count: number) => void;
  onDelete: () => void;
  onCancel: () => void;
  onUndo: (() => void) | null;
}) {
  const remaining = row.item.sets - row.logged.length;
  const change = (id: string, value: number) => onDraft(id === "load" ? [value, entry[1]] : [entry[0], value]);
  const heading = editing ? `Edit set ${index + 1}` : remaining > 0 ? `Set ${index + 1} of ${row.item.sets}` : `Extra set ${index + 1}`;

  return (
    <Slab tone={tone} label="Log a set">
      <div class="slab-head">
        <p>
          <strong>{row.exercise.name}</strong>
          <span>{heading}</span>
        </p>
        {editing ? (
          <button class="quiet" onClick={onCancel}>Cancel</button>
        ) : (
          <div class="slab-side">
            <RestClock />
            {onUndo && <button class="quiet" onClick={onUndo}>Undo</button>}
          </div>
        )}
      </div>
      <Fields fields={fieldsFor(row, entry)} onChange={change}>
        {(openPad) => {
          if (entry[0] == null) {
            return <button class="button strong" onClick={() => openPad("load")}>Enter weight</button>;
          }
          if (!entry[1]) {
            return <button class="button strong" onClick={() => openPad("amount")}>Enter {UNIT_NAME[row.exercise.unit]}</button>;
          }
          if (editing) {
            return (
              <>
                <button class="button" onClick={onDelete}>Delete set</button>
                <button class="button strong" onClick={() => onLog(1)}>Save set</button>
              </>
            );
          }
          return (
            <>
              {remaining > 1 && (
                <button class="button" onClick={() => onLog(remaining)}>
                  {row.logged.length ? `Log last ${remaining}` : `Log all ${remaining}`}
                </button>
              )}
              <button class="button strong" onClick={() => onLog(1)}>Log set {index + 1}</button>
            </>
          );
        }}
      </Fields>
    </Slab>
  );
}

export function useDraft(slot: string, initial: SetEntry): [SetEntry, (entry: SetEntry) => void] {
  const [draft, setDraft] = useState<{ slot: string; entry: SetEntry } | null>(null);
  return [draft?.slot === slot ? draft.entry : initial, (entry) => setDraft({ slot, entry })];
}
