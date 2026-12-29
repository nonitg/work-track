const ALIASES: Record<string, string> = {
  bb: "barbell",
  db: "dumbbell",
  ohp: "overhead press",
  rdl: "romanian deadlift",
};

function squash(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function matchesSearch(name: string, query: string): boolean {
  const target = squash(name);
  return query.toLowerCase().split(/\s+/).every((word) => target.includes(squash(ALIASES[word] ?? word)));
}
