import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "wt_auth";
const DAY_MS = 24 * 60 * 60 * 1000;
const LIFETIME_DAYS = 90;
const RENEW_AFTER_DAYS = 7;

export type Session = "valid" | "renew" | "none";

function secureEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sign(issued: string): string {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) throw new Error("COOKIE_SECRET is not set");
  return createHmac("sha256", secret).update(issued).digest("hex");
}

function buildCookie(value: string, maxAgeSeconds: number): string {
  const secure = process.env.VERCEL ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export function openCookie(now = Date.now()): string {
  const issued = String(now);
  return buildCookie(`${issued}.${sign(issued)}`, LIFETIME_DAYS * 24 * 60 * 60);
}

export function closedCookie(): string {
  return buildCookie("", 0);
}

export function readSession(request: Request, now = Date.now()): Session {
  const header = request.headers.get("cookie") ?? "";
  const token = header.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];
  const [issued, signature] = token?.split(".") ?? [];
  if (!issued || !signature || !secureEqual(signature, sign(issued))) return "none";
  const ageDays = (now - Number(issued)) / DAY_MS;
  if (!(ageDays >= 0 && ageDays <= LIFETIME_DAYS)) return "none";
  return ageDays > RENEW_AFTER_DAYS ? "renew" : "valid";
}

export function passcodeMatches(attempt: unknown): boolean {
  const expected = process.env.APP_PASSCODE;
  if (!expected) throw new Error("APP_PASSCODE is not set");
  return typeof attempt === "string" && secureEqual(attempt, expected);
}
