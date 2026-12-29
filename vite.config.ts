import { defineConfig } from "vitest/config";
import { localApi } from "./dev/local-api.ts";
import vercel from "./vercel.json" with { type: "json" };

const siteWide = vercel.headers.find(({ source }) => source === "/(.*)")!;

export default defineConfig({
  appType: "mpa",
  envDir: false,
  plugins: [localApi()],
  preview: { headers: Object.fromEntries(siteWide.headers.map(({ key, value }) => [key, value])) },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
