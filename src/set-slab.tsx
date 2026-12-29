import { signal } from "@preact/signals";
import { formatNumber } from "./format";
import type { SetEntry } from "./model";
import { RestClock } from "./rest";
import { read } from "./store";
import { Fields, once, Slab, SlabButton, type Field, type Tone } from "./slab";
import type { Row } from "./training";

type Draft = { slot: string; entry: SetEntry };

const DRAFT_KEY = "work-track.v1.draft";
const LIGHT_LOAD = 40;
const MAX_LOAD = 1500;
const MAX_AMOUNT = 999;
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
    max: MAX_AMOUNT,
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
    max: MAX_LOAD,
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
  const fields = fieldsFor(row, entry);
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
          <button class="quiet" onClick={once(onCancel)}>Cancel</button>
        ) : (
          <div class="slab-side">
            <RestClock />
            {onUndo && <button class="quiet" onClick={once(onUndo)}>Undo</button>}
          </div>
        )}
      </div>
      <Fields fields={fields} onChange={change}>
        {(openPad) => {
          const missing = fields.find(({ id, value }) => (id === "load" ? value == null : !value));
          const enter = missing && <SlabButton strong onClick={() => openPad(missing.id)}>Enter {missing.label}</SlabButton>;
          if (editing) {
            return (
              <>
                <SlabButton onClick={onDelete}>Delete set</SlabButton>
                {enter ?? <SlabButton strong onClick={() => onLog(1)}>Save set</SlabButton>}
              </>
            );
          }
          if (enter) return enter;
          return (
            <>
              {remaining > 1 && (
                <SlabButton onClick={() => onLog(remaining)}>
                  {row.logged.length ? `Log last ${remaining}` : `Log all ${remaining}`}
                </SlabButton>
              )}
              <SlabButton strong onClick={() => onLog(1)}>Log set {index + 1}</SlabButton>
            </>
          );
        }}
      </Fields>
    </Slab>
  );
}

const draft = signal(read<Draft>(DRAFT_KEY));

export function clearDraft() {
  draft.value = null;
  localStorage.removeItem(DRAFT_KEY);
}

export function useDraft(slot: string, initial: SetEntry): [SetEntry, (entry: SetEntry) => void] {
  const entry = draft.value?.slot === slot ? draft.value.entry : initial;
  return [entry, (next) => {
    draft.value = { slot, entry: next };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft.value));
  }];
}
