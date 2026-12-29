import { signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";

const KEY = "work-track.v1.rest";
const HIDE_AFTER_SECONDS = 15 * 60;

const startedAt = signal(Number(localStorage.getItem(KEY)));

export function startRest() {
  startedAt.value = Date.now();
  localStorage.setItem(KEY, String(startedAt.value));
}

export function RestClock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt.value]);

  const seconds = Math.max(0, Math.floor((now - startedAt.value) / 1000));
  if (seconds > HIDE_AFTER_SECONDS) return null;
  return (
    <span class="rest" role="timer">
      Rest {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}
