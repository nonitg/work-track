import { batch, computed, signal } from "@preact/signals";
import { trainingDay } from "./dates";
import { applyOp, keyOf, type Op, type State } from "./model";

type Outbox = Record<string, Op>;
type SyncStatus = { kind: "idle" | "saving" } | { kind: "waiting" | "failed"; message: string };

const BASE_KEY = "work-track.v1.base";
const OUTBOX_KEY = "work-track.v1.outbox";
const RETRY_MS = 15_000;
const TIMEOUT_MS = 20_000;

function read<T>(key: string): T | null {
  const text = localStorage.getItem(key);
  return text ? (JSON.parse(text) as T) : null;
}

const base = signal<State | null>(read<State>(BASE_KEY));
const outbox = signal<Outbox>(read<Outbox>(OUTBOX_KEY) ?? {});

export const state = computed(() => base.value && Object.values(outbox.value).reduce(applyOp, base.value));
export const pending = computed(() => Object.keys(outbox.value).length);
export const status = signal<SyncStatus>({ kind: "idle" });
export const signedOut = signal(false);
export const today = signal(trainingDay(new Date()));

let running = false;
let retry: ReturnType<typeof setTimeout> | undefined;

function setOutbox(next: Outbox) {
  outbox.value = next;
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
}

export function commit(op: Op) {
  setOutbox({ ...outbox.value, [keyOf(op)]: op });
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

function accept(sent: Outbox, next: State) {
  const unsent = Object.entries(outbox.value).filter(([key, op]) => sent[key] !== op);
  batch(() => {
    base.value = next;
    setOutbox(Object.fromEntries(unsent));
  });
  localStorage.setItem(BASE_KEY, JSON.stringify(next));
}

function describe(rejected: { message: string }[]): SyncStatus {
  const first = rejected[0];
  return first ? { kind: "failed", message: `The server refused a change: ${first.message}` } : { kind: "idle" };
}

async function syncOnce(): Promise<boolean> {
  const sent = outbox.value;
  const response = await push(Object.values(sent));
  if (response.status === 401) {
    signedOut.value = true;
    return false;
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.message ?? `The server answered with status ${response.status}.`);
  }
  signedOut.value = false;
  accept(sent, body.state);
  status.value = describe(body.rejected);
  return pending.value > 0;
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

export async function signOut() {
  await fetch("/api/session", { method: "DELETE" });
  localStorage.clear();
  location.reload();
}

export function reloadFromServer() {
  localStorage.removeItem(BASE_KEY);
  location.reload();
}

export function startSync() {
  const wake = () => {
    if (document.hidden) return;
    today.value = trainingDay(new Date());
    void sync();
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  setInterval(() => (today.value = trainingDay(new Date())), 60_000);
  void sync();
}
