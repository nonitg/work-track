import { useState } from "preact/hooks";
import { shortDate } from "./dates";
import { formatNumber } from "./format";
import type { State } from "./model";
import { PROTEIN_GOAL } from "./plan-notes";
import { Fields, Slab } from "./slab";
import { commit } from "./store";

export type Panel = "weight" | "protein" | "sport";

const SPORTS = ["Ruck", "Badminton", "Pickleball", "Basketball", "Hike", "Walk"];

const proteinOn = (data: State, date: string) => data.protein.find((row) => row.date === date)?.grams ?? 0;

export function DailyRows({ data, date, isToday, onOpen }: {
  data: State;
  date: string;
  isToday: boolean;
  onOpen: (panel: Panel) => void;
}) {
  const weight = data.weights.findLast((row) => row.date <= date);
  const moved = data.mobility.includes(date);
  const sports = data.cardio.filter((row) => row.date === date);
  return (
    <section class="daily">
      <h2>{isToday ? "Also today" : "Also that day"}</h2>
      <button class="line" onClick={() => onOpen("weight")}>
        <span>Weigh in</span>
        <span class="value">
          {!weight ? "Add" : weight.date === date ? `${formatNumber(weight.kg)} kg` : `${formatNumber(weight.kg)} kg on ${shortDate(weight.date, date)}`}
        </span>
      </button>
      <button class="line" onClick={() => onOpen("protein")}>
        <span>Protein</span>
        <span class="value">{proteinOn(data, date)} of {PROTEIN_GOAL} g</span>
      </button>
      <button class="line" onClick={() => onOpen("sport")}>
        <span>Sport or ruck</span>
        <span class="value">{sports.length ? sports.map((row) => `${row.type} ${row.minutes} min`).join(", ") : "Add"}</span>
      </button>
      <button class="line" aria-pressed={moved} onClick={() => commit({ kind: "mobility", date, done: !moved })}>
        <span>Ankle mobility</span>
        <span class={moved ? "check on" : "check"} />
      </button>
    </section>
  );
}

function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div class="slab-head">
      <p><strong>{title}</strong></p>
      <button class="quiet" onClick={onClose}>Close</button>
    </div>
  );
}

function WeightPanel({ data, date, onClose }: { data: State; date: string; onClose: () => void }) {
  const latest = data.weights.findLast((row) => row.date <= date)?.kg ?? null;
  const [kg, setKg] = useState(latest);
  const field = { id: "kg", label: "body weight", value: kg, display: kg == null ? "–" : kg.toFixed(1), unit: "kg", step: 0.1 };
  return (
    <Slab tone="plain" label="Weigh in">
      <PanelHead title="Weigh in" onClose={onClose} />
      <Fields fields={[field]} onChange={(_, value) => setKg(value)}>
        {(openPad) => (
          <button
            class="button strong"
            onClick={() => {
              if (!kg) return openPad("kg");
              commit({ kind: "weight", date, kg });
              onClose();
            }}
          >
            {kg ? "Save weight" : "Enter weight"}
          </button>
        )}
      </Fields>
    </Slab>
  );
}

function ProteinPanel({ data, date, onClose }: { data: State; date: string; onClose: () => void }) {
  const total = proteinOn(data, date);
  const [grams, setGrams] = useState(30);
  const save = (next: number) => {
    commit({ kind: "protein", date, grams: next });
    onClose();
  };
  const field = { id: "grams", label: "grams", value: grams, display: String(grams), unit: "g", step: 5, whole: true };
  return (
    <Slab tone="plain" label="Protein">
      <PanelHead title={`Protein, ${total} g so far`} onClose={onClose} />
      <Fields fields={[field]} onChange={(_, value) => setGrams(value)}>
        {() => (
          <>
            {total > 0 && <button class="button" onClick={() => save(0)}>Reset to 0</button>}
            <button class="button strong" onClick={() => save(total + grams)}>Add {grams} g</button>
          </>
        )}
      </Fields>
    </Slab>
  );
}

function SportPanel({ data, date, onClose }: { data: State; date: string; onClose: () => void }) {
  const logged = data.cardio.filter((row) => row.date === date);
  const [type, setType] = useState(logged[0]?.type ?? SPORTS[0]!);
  const existing = logged.find((row) => row.type === type);
  const [draft, setDraft] = useState<number | null>(null);
  const minutes = draft ?? existing?.minutes ?? 60;
  const save = (value: number) => {
    commit({ kind: "cardio", date, type, minutes: value });
    onClose();
  };
  const field = { id: "minutes", label: "minutes", value: minutes, display: String(minutes), unit: "min", step: 15, whole: true };
  return (
    <Slab tone="sport" label="Sport or ruck">
      <PanelHead title="Sport or ruck" onClose={onClose} />
      <div class="choices" role="group" aria-label="Activity">
        {SPORTS.map((name) => (
          <button key={name} aria-pressed={name === type} onClick={() => { setType(name); setDraft(null); }}>{name}</button>
        ))}
      </div>
      <Fields fields={[field]} onChange={(_, value) => setDraft(value)}>
        {() => (
          <>
            {existing && <button class="button" onClick={() => save(0)}>Remove</button>}
            <button class="button strong" disabled={!minutes} onClick={() => save(minutes)}>Save {type.toLowerCase()}</button>
          </>
        )}
      </Fields>
    </Slab>
  );
}

export function DailyPanel(props: { panel: Panel; data: State; date: string; onClose: () => void }) {
  if (props.panel === "weight") return <WeightPanel {...props} />;
  if (props.panel === "protein") return <ProteinPanel {...props} />;
  return <SportPanel {...props} />;
}
