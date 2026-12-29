export type SyncResult = { rejected: { index: number; message: string }[]; state: unknown };

async function callFunction<T>(name: string, args: object): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are not set");
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`Supabase answered ${response.status}: ${await response.text()}`);
  return response.json();
}

export function runSync(ops: unknown[]): Promise<SyncResult> {
  return callFunction("sync", { ops });
}

export function countSignIn(client: string): Promise<number> {
  return callFunction("count_sign_in", { client });
}
