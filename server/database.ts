export type SyncResult = { rejected: { index: number; message: string }[]; state: unknown };

export async function runSync(ops: unknown[]): Promise<SyncResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are not set");
  const response = await fetch(`${url}/rest/v1/rpc/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify({ ops }),
  });
  if (!response.ok) throw new Error(`Supabase answered ${response.status}: ${await response.text()}`);
  return response.json();
}
