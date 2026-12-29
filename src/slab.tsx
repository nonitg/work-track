import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { Focus } from "./model";

export type Tone = Focus | "sport" | "plain";
export type Field = {
  id: string;
  label: string;
  value: number | null;
  display: string;
  unit: string;
  step: number;
  max: number;
  whole?: boolean;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
const DECIMALS = 2;
const SETTLE_MS = 350;

let settledAt = 0;

export function Slab({ tone, label, children }: { tone: Tone; label: string; children: ComponentChildren }) {
  return (
    <section class={`slab plate-${tone}`} aria-label={label}>
      {children}
    </section>
  );
}

export function once(onClick: () => void) {
  return () => {
    if (performance.now() < settledAt) return;
    settledAt = performance.now() + SETTLE_MS;
    onClick();
  };
}

export function SlabButton({ strong, disabled, onClick, children }: {
  strong?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ComponentChildren;
}) {
  return <button class={strong ? "button strong" : "button"} disabled={disabled} onClick={once(onClick)}>{children}</button>;
}

function press(text: string, key: string, max: number): string {
  if (key === "back") return text.slice(0, -1);
  const next = text + key;
  const decimals = next.split(".")[1]?.length ?? 0;
  if ((key === "." && text.includes(".")) || decimals > DECIMALS || Number(next) > max) return text;
  return next;
}

function Stepper({ field, onChange, onOpen }: { field: Field; onChange: (value: number) => void; onOpen: () => void }) {
  const current = field.value ?? 0;
  const step = (direction: number) => onChange(Math.min(field.max, Math.max(0, Math.round((current + direction * field.step) * 100) / 100)));
  return (
    <div class="stepper" role="group" aria-label={field.label}>
      <button class="step" onClick={() => step(-1)} aria-label={`Less ${field.label}`}>−</button>
      <button class="numeral" onClick={onOpen} aria-label={`Type ${field.label}, now ${field.display} ${field.unit}`}>
        <strong>{field.display}</strong>
        <span>{field.unit}</span>
      </button>
      <button class="step" onClick={() => step(1)} aria-label={`More ${field.label}`}>+</button>
    </div>
  );
}

function Keypad({ field, onChange, onClose }: { field: Field; onChange: (value: number) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const keys = field.whole ? KEYS.map((key) => (key === "." ? "" : key)) : KEYS;

  function type(key: string) {
    const next = press(text, key, field.max);
    setText(next);
    onChange(Number(next) || 0);
  }

  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        event.preventDefault();
        onClose();
      }
      const key = event.key === "Backspace" ? "back" : event.key;
      if (key && keys.includes(key)) type(key);
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  });

  return (
    <div class="keys">
      {keys.map((key) => key ? (
        <button key={key} onClick={() => type(key)} aria-label={key === "back" ? "Delete digit" : key}>
          {key === "back" ? "⌫" : key}
        </button>
      ) : <span key="blank" />)}
    </div>
  );
}

function TypingRow({ fields, openId, onOpen, onClose }: {
  fields: Field[];
  openId: string;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div class="fields typing">
      {fields.map((field) => (
        <button
          key={field.id}
          class="numeral"
          aria-pressed={field.id === openId}
          aria-label={`Type ${field.label}, now ${field.display} ${field.unit}`}
          onClick={() => onOpen(field.id)}
        >
          <strong>{field.display}</strong>
          <span>{field.unit}</span>
        </button>
      ))}
      <button class="quiet" onClick={onClose}>Done</button>
    </div>
  );
}

export function Fields({ fields, onChange, children }: {
  fields: Field[];
  onChange: (id: string, value: number) => void;
  children: (openPad: (id: string) => void) => ComponentChildren;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = fields.find((field) => field.id === openId);
  const close = () => setOpenId(null);
  return (
    <>
      {open ? (
        <>
          <TypingRow fields={fields} openId={open.id} onOpen={setOpenId} onClose={close} />
          <Keypad key={open.id} field={open} onChange={(value) => onChange(open.id, value)} onClose={close} />
        </>
      ) : (
        <div class="fields">
          {fields.map((field) => (
            <Stepper key={field.id} field={field} onChange={(value) => onChange(field.id, value)} onOpen={() => setOpenId(field.id)} />
          ))}
        </div>
      )}
      <div class="actions">{children(setOpenId)}</div>
    </>
  );
}
