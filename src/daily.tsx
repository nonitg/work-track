import { useState } from "preact/hooks";
import { shortDate } from "./dates";
import { formatNumber } from "./format";
import type { State } from "./model";
import { PROTEIN_GOAL } from "./plan-notes";
import { Fields, Slab, SlabButton } from "./slab";
import { commit } from "./store";

export type Panel = "weight" | "protein" | "sport";

const SPORTS = ["Badminton", "Rock climbing", "Pickleball", "Basketball", "Hike", "Walk"];

const proteinOn = (data: State, date: string) => data.protein.find((row) => row.date === date)?.grams ?? 0;

export function DailyRows({ data, date, isToday, onOpen }: {
  data: State;
  date: string;
  isToday: boolean;
  onOpen: (panel: Panel) => void;
}) {
  const weight = data.weights.findLast((row) => row.date <= date);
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
        <span>Sport</span>
        <span class="value">{sports.length ? sports.map((row) => `${row.type} ${row.minutes} min`).join(", ") : "Add"}</span>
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
  const field = { id: "kg", label: "body weight", value: kg, display: kg == null ? "–" : formatNumber(kg), unit: "kg", step: 0.1, max: 300 };
  return (
    <Slab tone="plain" label="Weigh in">
      <PanelHead title="Weigh in" onClose={onClose} />
      <Fields fields={[field]} onChange={(_, value) => setKg(value)}>
        {(openPad) => (
          <SlabButton
            strong
            onClick={() => {
              if (!kg) return openPad("kg");
              commit({ kind: "weight", date, kg });
              onClose();
            }}
          >
            {kg ? "Save weight" : "Enter weight"}
          </SlabButton>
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
  const field = { id: "grams", label: "grams", value: grams, display: String(grams), unit: "g", step: 5, max: 500, whole: true };
  return (
    <Slab tone="plain" label="Protein">
      <PanelHead title={`Protein, ${total} g so far`} onClose={onClose} />
      <Fields fields={[field]} onChange={(_, value) => setGrams(value)}>
        {() => (
          <>
            {total > 0 && <SlabButton onClick={() => save(0)}>Reset to 0</SlabButton>}
            <SlabButton strong disabled={!grams} onClick={() => save(total + grams)}>Add {grams} g</SlabButton>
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
  const field = { id: "minutes", label: "minutes", value: minutes, display: String(minutes), unit: "min", step: 15, max: 999, whole: true };
  return (
    <Slab tone="sport" label="Sport">
      <PanelHead title="Sport" onClose={onClose} />
      <div class="choices" role="group" aria-label="Activity">
        {SPORTS.map((name) => (
          <button key={name} aria-pressed={name === type} onClick={() => { setType(name); setDraft(null); }}>{name}</button>
        ))}
      </div>
      <Fields fields={[field]} onChange={(_, value) => setDraft(value)}>
        {() => (
          <>
            {existing && <SlabButton onClick={() => save(0)}>Remove</SlabButton>}
            <SlabButton strong disabled={!minutes} onClick={() => save(minutes)}>Save {type.toLowerCase()}</SlabButton>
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
