import { useState } from "preact/hooks";
import { LiftScreen } from "./lift";
import { PlanScreen } from "./plan";
import { ProgressScreen } from "./progress";
import { route } from "./router";
import { SignIn } from "./signin";
import { pending, signedOut, state, status, today } from "./store";
import { Train } from "./train";
import { plural } from "./format";

const TABS = [
  { label: "Train", href: "#/", screens: ["train"] },
  { label: "Progress", href: "#/progress", screens: ["progress", "lift"] },
  { label: "Plan", href: "#/plan", screens: ["plan"] },
];

function Tabs() {
  return (
    <nav class="tabs" aria-label="Main">
      {TABS.map(({ label, href, screens }) => (
        <a key={href} href={href} aria-current={screens.includes(route.value.screen) ? "page" : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}

function SyncNote() {
  const [open, setOpen] = useState(false);
  const current = status.value;
  if (signedOut.value) return <a class="sync-note" href="#/signin">Sign in to sync</a>;
  if (current.kind !== "waiting" && current.kind !== "failed") return null;
  const label = current.kind === "waiting" ? "Offline" : "Not synced";
  const count = pending.value ? `, ${plural(pending.value, "change")} kept` : "";
  return (
    <button class="sync-note" onClick={() => setOpen(!open)} aria-expanded={open}>
      {open ? current.message : label + count}
    </button>
  );
}

function Screen() {
  const current = route.value;
  switch (current.screen) {
    case "progress":
      return <ProgressScreen />;
    case "lift":
      return <LiftScreen key={current.exercise} exerciseId={current.exercise} />;
    case "plan":
      return <PlanScreen />;
    default: {
      const date = current.screen === "train" && current.date ? current.date : today.value;
      return <Train key={date} date={date} />;
    }
  }
}

function FirstLoad() {
  const current = status.value;
  return <p class="first-load">{"message" in current ? current.message : "Loading your training"}</p>;
}

export function App() {
  if (signedOut.value && (!state.value || route.value.screen === "signin")) return <SignIn />;
  if (!state.value) return <FirstLoad />;
  return (
    <>
      <header class="masthead">
        <Tabs />
        <SyncNote />
      </header>
      <Screen />
    </>
  );
}
