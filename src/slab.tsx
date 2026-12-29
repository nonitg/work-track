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
  whole?: boolean;
  shortcut?: { label: string; value: number };
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
const MAX_DIGITS = 4;

export function Slab({ tone, label, children }: { tone: Tone; label: string; children: ComponentChildren }) {
  return (
    <section class={`slab plate-${tone}`} aria-label={label}>
      {children}
    </section>
  );
}

function press(text: string, key: string): string {
  if (key === "back") return text.slice(0, -1);
  if (key === "." && text.includes(".")) return text;
  if (text.replace(".", "").length >= MAX_DIGITS) return text;
  return text + key;
}

function Stepper({ field, onChange, onOpen }: { field: Field; onChange: (value: number) => void; onOpen: () => void }) {
  const current = field.value ?? 0;
  const step = (direction: number) => onChange(Math.max(0, Math.round((current + direction * field.step) * 100) / 100));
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

function Keypad({ field, onChange, onClose, closeLabel }: {
  field: Field;
  onChange: (value: number) => void;
  onClose: () => void;
  closeLabel: string;
}) {
  const [text, setText] = useState("");
  const keys = field.whole ? KEYS.map((key) => (key === "." ? "" : key)) : KEYS;

  function type(key: string) {
    const next = press(text, key);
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
    <div class="keypad">
      <div class="keys">
        {keys.map((key) => key ? (
          <button key={key} onClick={() => type(key)} aria-label={key === "back" ? "Delete digit" : key}>
            {key === "back" ? "⌫" : key}
          </button>
        ) : <span key="blank" />)}
      </div>
      <div class="actions">
        {field.shortcut && (
          <button class="button" onClick={() => { onChange(field.shortcut!.value); onClose(); }}>
            {field.shortcut.label}
          </button>
        )}
        <button class="button strong" onClick={onClose}>{closeLabel}</button>
      </div>
    </div>
  );
}

export function Fields({ fields, onChange, children }: {
  fields: Field[];
  onChange: (id: string, value: number) => void;
  children: (openPad: (id: string) => void) => ComponentChildren;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const index = fields.findIndex((field) => field.id === openId);
  const open = fields[index];
  const following = fields[index + 1];

  if (!open) {
    return (
      <>
        <div class="fields">
          {fields.map((field) => (
            <Stepper
              key={field.id}
              field={field}
              onChange={(value) => onChange(field.id, value)}
              onOpen={() => setOpenId(field.id)}
            />
          ))}
        </div>
        <div class="actions">{children(setOpenId)}</div>
      </>
    );
  }

  return (
    <>
      <div class="fields typing">
        {fields.map((field) => (
          <button
            key={field.id}
            class="numeral"
            aria-pressed={field.id === openId}
            aria-label={`Type ${field.label}, now ${field.display} ${field.unit}`}
            onClick={() => setOpenId(field.id)}
          >
            <strong>{field.display}</strong>
            <span>{field.unit}</span>
          </button>
        ))}
      </div>
      <Keypad
        key={open.id}
        field={open}
        onChange={(value) => onChange(open.id, value)}
        onClose={() => setOpenId(following?.id ?? null)}
        closeLabel={following ? `Next, ${following.label}` : "Done"}
      />
    </>
  );
}
