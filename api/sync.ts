import { runSync } from "../server/database.js";
import { fail, guarded } from "../server/respond.js";
import { openCookie, readSession } from "../server/session.js";

export function POST(request: Request): Promise<Response> {
  return guarded("sync", async () => {
    const session = readSession(request);
    if (session === "none") return fail(401, "signed_out", "Enter your passcode to sync.");
    const ops = await request.json().catch(() => null);
    if (!Array.isArray(ops)) return fail(400, "bad_changes", "Expected a list of changes.");
    const headers = session === "renew" ? { "Set-Cookie": openCookie() } : undefined;
    return Response.json(await runSync(ops), { headers });
  });
}
