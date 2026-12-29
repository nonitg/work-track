import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

let files: Map<string, Buffer>;
let failing: Set<string>;
let requested: string[];
let server: Server;
let origin: string;

async function readBuild(): Promise<Map<string, Buffer>> {
  const entries = await readdir("dist", { recursive: true, withFileTypes: true });
  const paths = entries.filter((entry) => entry.isFile()).map((entry) => `${entry.parentPath}/${entry.name}`);
  return new Map(await Promise.all(paths.map(async (path) => [path.slice("dist".length), await readFile(path)] as const)));
}

function answer(path: string): { status: number; body?: Buffer } {
  if (failing.has(path)) return { status: 500 };
  const body = files.get(path === "/" ? "/index.html" : path);
  return body ? { status: 200, body } : { status: 404 };
}

function deploy(title: string, script: string) {
  const html = files.get("/index.html")!.toString();
  const [current] = html.match(/\/assets\/[^"]+\.js/)!;
  files.set(script, files.get(current)!);
  files.delete(current);
  files.set("/index.html", Buffer.from(html.replace(current, script).replace(/<title>.*</, `<title>${title}<`)));
}

function shutDown() {
  server.closeAllConnections();
  server.close();
}

function cachedPaths(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return keys.flat().map((request) => new URL(request.url).pathname);
  });
}

function received(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { received: string[] }).received);
}

async function firstVisit(page: Page) {
  await page.goto(origin);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
}

async function reloadUntilChecked(page: Page, lastRequest: string) {
  requested = [];
  await page.reload();
  await expect.poll(() => requested).toContain(lastRequest);
}

test.beforeEach(async ({ page }) => {
  files = await readBuild();
  failing = new Set();
  requested = [];
  server = createServer((req, res) => {
    requested.push(req.url!);
    const { status, body } = answer(req.url!);
    const type = TYPES[extname(req.url!)] ?? "text/html";
    res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-cache" }).end(body);
  });
  await once(server.listen(0, "127.0.0.1"), "listening");
  origin = `http://localhost:${(server.address() as AddressInfo).port}/`;
  await page.addInitScript(() => {
    const received: string[] = [];
    Object.assign(window, { received });
    navigator.serviceWorker.addEventListener("message", (event) => received.push(event.data.type));
  });
});

test.afterEach(shutDown);

test("opens with no connection after one visit", async ({ page }) => {
  await firstVisit(page);
  shutDown();
  await page.reload();
  await expect(page).toHaveTitle("Work Track");
  await expect(page.locator("#app > *").first()).toBeVisible();
  expect(await page.evaluate(() => document.fonts.load("16px Archivo").then((fonts) => fonts.length))).toBe(1);
});

test("a new deploy is announced, then opens on the next load", async ({ page }) => {
  await firstVisit(page);
  deploy("Second", "/assets/second.js");
  await page.reload();
  await expect(page).toHaveTitle("Work Track");
  await expect.poll(() => received(page)).toEqual(["updated"]);
  const cached = await cachedPaths(page);
  expect(cached.filter((path) => path.endsWith(".js"))).toEqual(["/assets/second.js"]);
  shutDown();
  await page.reload();
  await expect(page).toHaveTitle("Second");
  await expect(page.locator("#app > *").first()).toBeVisible();
});

test("a failed check keeps the working copy", async ({ page }) => {
  await firstVisit(page);
  const before = (await cachedPaths(page)).sort();

  failing.add("/");
  await reloadUntilChecked(page, "/");

  failing = new Set(["/assets/second.js"]);
  deploy("Second", "/assets/second.js");
  await reloadUntilChecked(page, "/assets/second.js");

  expect((await cachedPaths(page)).filter((path) => before.includes(path)).sort()).toEqual(before);
  expect(await received(page)).toEqual([]);
  await page.reload();
  await expect(page).toHaveTitle("Work Track");

  failing.clear();
  await page.evaluate(() => navigator.serviceWorker.controller!.postMessage({ type: "check" }));
  await expect.poll(() => received(page)).toEqual(["updated"]);
});
