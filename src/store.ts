import { batch, computed, signal } from "@preact/signals";
import { trainingDay } from "./dates";
import { plural } from "./format";
import { applyOp, keyOf, type Op, type StampedOp, type State } from "./model";

type Outbox = Record<string, StampedOp>;
type Reply = { rejected: { index: number; message: string }[]; state: State };
type SyncStatus = { kind: "idle" | "saving" } | { kind: "waiting" | "failed"; message: string };

const BASE_KEY = "work-track.v1.base";
const OUTBOX_KEY = "work-track.v1.outbox";
const STAMP_KEY = "work-track.v1.stamp";
const RETRY_MS = 15_000;
const TIMEOUT_MS = 20_000;

export function read<T>(key: string): T | null {
  const text = localStorage.getItem(key);
  return text ? (JSON.parse(text) as T) : null;
}

const readOutbox = () => read<Outbox>(OUTBOX_KEY) ?? {};

const base = signal<State | null>(read<State>(BASE_KEY));
const outbox = signal<Outbox>(readOutbox());

export const state = computed(() => base.value && Object.values(outbox.value).reduce(applyOp, base.value));
export const pending = computed(() => Object.keys(outbox.value).length);
export const status = signal<SyncStatus>({ kind: "idle" });
export const signedOut = signal(false);
export const today = signal(trainingDay(new Date()));

let running = false;
let retry: ReturnType<typeof setTimeout> | undefined;

function nextStamp(): number {
  const stamp = Math.max(Date.now(), (read<number>(STAMP_KEY) ?? 0) + 1);
  localStorage.setItem(STAMP_KEY, String(stamp));
  return stamp;
}

function readFromPhone() {
  batch(() => {
    base.value = read<State>(BASE_KEY);
    outbox.value = readOutbox();
  });
}

function saveOutbox(next: Outbox) {
  outbox.value = next;
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
}

export function commit(op: Op) {
  saveOutbox({ ...readOutbox(), [keyOf(op)]: { ...op, at: nextStamp() } });
  void sync();
}

async function push(ops: Op[]): Promise<Response> {
  return fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ops),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

function accept(sent: Outbox, refused: string[], next: State) {
  const kept = Object.entries(readOutbox()).filter(([key, op]) => refused.includes(key) || sent[key]?.at !== op.at);
  batch(() => {
    base.value = next;
    saveOutbox(Object.fromEntries(kept));
  });
  localStorage.setItem(BASE_KEY, JSON.stringify(next));
}

async function syncOnce(): Promise<boolean> {
  const sent = readOutbox();
  const before = localStorage.getItem(BASE_KEY);
  const response = await push(Object.values(sent));
  if (response.status === 401) {
    signedOut.value = true;
    return false;
  }
  const body = (await response.json().catch(() => null)) as (Reply & { message?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.message ?? `The server answered with status ${response.status}.`);
  }
  signedOut.value = false;
  if (localStorage.getItem(BASE_KEY) !== before) return true;
  const refused = body.rejected.map(({ index }) => Object.keys(sent)[index]!);
  accept(sent, refused, body.state);
  const problem = body.rejected[0];
  status.value = problem ? { kind: "failed", message: `The server refused a change: ${problem.message}` } : { kind: "idle" };
  return pending.value > refused.length;
}

export async function sync() {
  if (running) return;
  running = true;
  clearTimeout(retry);
  status.value = { kind: "saving" };
  try {
    while (await syncOnce());
    if (signedOut.value) status.value = { kind: "idle" };
  } catch (error) {
    const offline = !navigator.onLine || error instanceof TypeError || (error as Error).name === "TimeoutError";
    status.value = offline
      ? { kind: "waiting", message: "No connection. Everything is kept on this phone and will sync by itself." }
      : { kind: "failed", message: (error as Error).message };
    retry = setTimeout(sync, RETRY_MS);
  } finally {
    running = false;
  }
}

export async function signIn(passcode: string): Promise<string | null> {
  try {
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (!response.ok) return (await response.json().catch(() => null))?.message ?? "Sign-in failed. Try again.";
  } catch {
    return "No connection. Try again when you are online.";
  }
  signedOut.value = false;
  await sync();
  return null;
}

export async function signOut(): Promise<string | null> {
  await sync();
  if (pending.value) return `${plural(pending.value, "change")} not synced yet. Signing out now would lose them.`;
  try {
    await fetch("/api/session", { method: "DELETE" });
  } catch {
    return "No connection. Try again when you are online.";
  }
  localStorage.clear();
  location.reload();
  return null;
}

export function reloadFromServer() {
  localStorage.removeItem(BASE_KEY);
  location.reload();
}

export function startSync() {
  const wake = () => {
    if (document.hidden) return;
    readFromPhone();
    today.value = trainingDay(new Date());
    void sync();
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  window.addEventListener("storage", readFromPhone);
  setInterval(() => (today.value = trainingDay(new Date())), 60_000);
  void sync();
}
