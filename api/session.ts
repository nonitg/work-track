import { fail, guarded } from "../server/respond.js";
import { closedCookie, openCookie, passcodeMatches } from "../server/session.js";

export function POST(request: Request): Promise<Response> {
  return guarded("sign_in", async () => {
    const body = await request.json().catch(() => null);
    if (!passcodeMatches(body?.passcode)) return fail(401, "wrong_passcode", "That passcode is not right.");
    return Response.json({ ok: true }, { headers: { "Set-Cookie": openCookie() } });
  });
}

export function DELETE(): Response {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": closedCookie() } });
}
