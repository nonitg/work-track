import { beforeAll, expect, test } from "vitest";
import { openCookie, passcodeMatches, readSession } from "../../server/session";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

beforeAll(() => {
  process.env.COOKIE_SECRET = "test-secret";
  process.env.APP_PASSCODE = "1234";
});

function requestWith(cookie: string): Request {
  return new Request("http://x/", { headers: { cookie: cookie.split(";")[0]! } });
}

test("cookies stay valid, renew after a week, and expire after 90 days", () => {
  expect(readSession(requestWith(openCookie(now)), now)).toBe("valid");
  expect(readSession(requestWith(openCookie(now - 8 * DAY)), now)).toBe("renew");
  expect(readSession(requestWith(openCookie(now - 91 * DAY)), now)).toBe("none");
});

test("forged or missing cookies are refused", () => {
  expect(readSession(new Request("http://x/"), now)).toBe("none");
  expect(readSession(requestWith(`wt_auth=${now}.${"0".repeat(64)}`), now)).toBe("none");
  expect(passcodeMatches("1234")).toBe(true);
  expect(passcodeMatches("12345")).toBe(false);
  expect(passcodeMatches(undefined)).toBe(false);
});
