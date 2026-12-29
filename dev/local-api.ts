import { once } from "node:events";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { buffer, json } from "node:stream/consumers";
import type { PGlite } from "@electric-sql/pglite";
import type { Connect, Plugin } from "vite";
import * as session from "../api/session.ts";
import * as sync from "../api/sync.ts";
import { callFunction, createDatabase } from "./database.ts";

type Handler = (request: Request) => Response | Promise<Response>;

const ROUTES: Record<string, Record<string, Handler>> = {
  "/api/session": { ...session },
  "/api/sync": { ...sync },
};

const FUNCTION_PATH = /^\/rest\/v1\/rpc\/(sync|count_sign_in)$/;

let database: Promise<PGlite> | undefined;
let backend: Promise<void> | undefined;

function openDatabase(): Promise<PGlite> {
  database ??= createDatabase({ seed: process.env.SEED ?? "dev/seed.sql" });
  return database;
}

async function resetDatabase() {
  const previous = database;
  database = undefined;
  await openDatabase();
  await (await previous)?.close();
}

async function answerRpc(req: IncomingMessage, res: ServerResponse) {
  const name = req.url?.match(FUNCTION_PATH)?.[1];
  if (req.method !== "POST" || !name) {
    res.writeHead(404).end();
    return;
  }
  const result = await callFunction(await openDatabase(), name, (await json(req)) as Record<string, unknown>);
  res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
}

async function startBackend() {
  const server = createServer((req, res) => {
    answerRpc(req, res).catch((error) => res.writeHead(500).end(String(error)));
  });
  server.unref();
  await once(server.listen(0, "127.0.0.1"), "listening");
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    SUPABASE_SERVICE_ROLE_KEY: "local",
    COOKIE_SECRET: "local",
    APP_PASSCODE: "0000",
  });
}

async function callHandler(handler: Handler, req: Connect.IncomingMessage, res: ServerResponse) {
  const request = new Request(new URL(req.originalUrl!, `http://${req.headers.host}`), {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body: await buffer(req),
  });
  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await buffer(response.body!));
}

async function serveApi(req: Connect.IncomingMessage, res: ServerResponse, next: Connect.NextFunction) {
  if (req.url === "/__reset" && req.method === "POST") {
    await resetDatabase();
    res.writeHead(204).end();
    return;
  }
  const route = ROUTES[req.url!];
  if (!route) return next();
  const handler = route[req.method!];
  if (!handler) {
    res.writeHead(405).end();
    return;
  }
  backend ??= startBackend();
  await backend;
  await callHandler(handler, req, res);
}

function install({ middlewares }: { middlewares: Connect.Server }) {
  middlewares.use((req, res, next) => void serveApi(req, res, next).catch(next));
}

export function localApi(): Plugin {
  return { name: "local-api", configureServer: install, configurePreviewServer: install };
}
