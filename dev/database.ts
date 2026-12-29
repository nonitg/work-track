import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = "supabase/migrations";

export async function createDatabase({ until, seed }: { until?: string; seed?: string } = {}): Promise<PGlite> {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  const files = (await readdir(MIGRATIONS)).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) {
    if (until && file >= until) break;
    await db.exec(await readFile(`${MIGRATIONS}/${file}`, "utf8"));
  }
  if (seed) await db.exec(await readFile(seed, "utf8"));
  return db;
}

export async function callSync(db: PGlite, ops: unknown[]) {
  const { rows } = await db.query<{ result: any }>("select public.sync($1::jsonb) as result", [JSON.stringify(ops)]);
  return rows[0]!.result;
}
