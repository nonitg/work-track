import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, expect, test, vi } from "vitest";
import { callSync, createDatabase } from "../../dev/database";
import type { SetEntry } from "../../src/model";

let db: PGlite;
let online: boolean;
const saved = new Map<string, string>();

async function answer(_: string, init: RequestInit): Promise<Response> {
  if (!online) throw new TypeError("offline");
  return Response.json(await callSync(db, JSON.parse(init.body as string)));
}

async function openTab() {
  vi.resetModules();
  const tab = await import("../../src/store");
  await tab.sync();
  return tab;
}

const squat = (...reps: number[]) => ({
  kind: "sets" as const, date: "2026-12-29", template: 1, exercise: 1, sets: reps.map((n): SetEntry => [135, n]),
});

beforeEach(async () => {
  db = await createDatabase();
  online = true;
  saved.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    clear: () => saved.clear(),
  });
  vi.stubGlobal("location", { reload: vi.fn() });
  vi.stubGlobal("fetch", answer);
});

test("sets logged offline survive another tab syncing", async () => {
  const first = await openTab();
  const second = await openTab();
  online = false;
  first.commit(squat(8, 8, 8));
  online = true;
  await second.sync();
  const { state } = await callSync(db, []);
  expect(state.days[0].lifts[0].sets).toHaveLength(3);
});

test("a stale tab does not resend its older list", async () => {
  const stale = await openTab();
  online = false;
  stale.commit(squat(8));
  online = true;
  const current = await openTab();
  current.commit(squat(8, 8, 8));
  await vi.waitFor(() => expect(current.pending.value).toBe(0));
  await stale.sync();
  expect(stale.state.value!.days[0]!.lifts[0]!.sets).toHaveLength(3);
});

test("a change the server refuses stays on the phone and blocks signing out", async () => {
  const tab = await openTab();
  tab.commit({ kind: "weight", date: "2026-12-29", kg: 7255 });
  await vi.waitFor(() => expect(tab.status.value.kind).toBe("failed"));
  await tab.sync();
  expect(tab.pending.value).toBe(1);
  expect(tab.state.value!.weights).toEqual([{ date: "2026-12-29", kg: 7255 }]);
  expect(await tab.signOut()).toBe("1 change not synced yet. Signing out now would lose them.");
  expect(saved.size).toBeGreaterThan(0);
});

test("a clock that jumps back does not make a new set look old", async () => {
  vi.spyOn(Date, "now").mockReturnValue(9_000_000);
  const before = await openTab();
  before.commit(squat(8));
  await vi.waitFor(() => expect(before.pending.value).toBe(0));
  vi.spyOn(Date, "now").mockReturnValue(1_000_000);
  const after = await openTab();
  after.commit(squat(8, 8));
  await vi.waitFor(() => expect(after.pending.value).toBe(0));
  vi.restoreAllMocks();
  expect(after.state.value!.days[0]!.lifts[0]!.sets).toHaveLength(2);
});
