import { useEffect, useRef, useState } from "preact/hooks";
import type { State } from "./model";
import { sessionsOf } from "./training";
import { plural } from "./format";

export function ExercisePicker({ data, hidden, onPick, onClose }: {
  data: State;
  hidden: number[];
  onPick: (id: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => dialog.current?.showModal(), []);

  const matches = data.exercises
    .filter((exercise) => !hidden.includes(exercise.id) && exercise.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map((exercise) => ({ exercise, times: sessionsOf(data, exercise.id).length }))
    .sort((a, b) => b.times - a.times);

  return (
    <dialog ref={dialog} class="picker" onClose={onClose} aria-label="Add exercise">
      <div class="picker-head">
        <input
          type="search"
          placeholder="Search exercises"
          aria-label="Search exercises"
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <button class="button" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <div class="picker-list">
        {matches.map(({ exercise, times }) => (
          <button key={exercise.id} class="line" onClick={() => onPick(exercise.id)}>
            <span>{exercise.name}</span>
            <span class="value">{times ? plural(times, "session") : "New"}</span>
          </button>
        ))}
        {!matches.length && <p>No exercise matches “{query}”.</p>}
      </div>
    </dialog>
  );
}
