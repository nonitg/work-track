import { signal } from "@preact/signals";

export type Route =
  | { screen: "train"; date: string | null }
  | { screen: "progress" }
  | { screen: "lift"; exercise: number }
  | { screen: "plan" }
  | { screen: "signin" };

const scrollPositions = new Map<string, number>();
let currentHash = location.hash;

function parse(hash: string): Route {
  const [, screen, detail = ""] = hash.split("/");
  if (screen === "progress" || screen === "plan" || screen === "signin") return { screen };
  if (screen === "lift" && Number(detail)) return { screen, exercise: Number(detail) };
  if (screen === "day" && /^\d{4}-\d{2}-\d{2}$/.test(detail)) return { screen: "train", date: detail };
  return { screen: "train", date: null };
}

export const route = signal<Route>(parse(location.hash));

function rememberScroll() {
  scrollPositions.set(currentHash, window.scrollY);
}

export function startRouter() {
  history.scrollRestoration = "manual";
  window.addEventListener("scroll", rememberScroll, { passive: true });
  window.addEventListener("hashchange", () => {
    currentHash = location.hash;
    const top = scrollPositions.get(currentHash) ?? 0;
    route.value = parse(currentHash);
    requestAnimationFrame(() => window.scrollTo(0, top));
  });
}
