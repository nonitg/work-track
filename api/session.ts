import { countSignIn } from "../server/database.js";
import { fail, guarded } from "../server/respond.js";
import { closedCookie, openCookie, passcodeMatches } from "../server/session.js";

const MAX_TRIES = 10;

export function POST(request: Request): Promise<Response> {
  return guarded("sign_in", async () => {
    const tries = await countSignIn(request.headers.get("x-real-ip") ?? "unknown");
    if (tries > MAX_TRIES) return fail(429, "too_many_tries", "Too many tries. Wait 15 minutes, then try again.");
    const body = await request.json().catch(() => null);
    if (!passcodeMatches(body?.passcode)) return fail(401, "wrong_passcode", "That passcode is not right.");
    return Response.json({ ok: true }, { headers: { "Set-Cookie": openCookie() } });
  });
}

export function DELETE(): Response {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": closedCookie() } });
}
