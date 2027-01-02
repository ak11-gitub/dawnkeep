import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";

const docs = new URL("../docs/", import.meta.url), read = (f) => readFileSync(new URL(f, docs), "utf8");
const files = [...read("sw.js").match(/const FILES = \[(.*?)\]/s)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
test("everything the app needs to start is saved for offline use", () => {
  for (const f of files) assert.ok(f === "./" || existsSync(new URL(f, docs)), `${f} is missing`);
  for (const f of readdirSync(docs).filter((x) => /\.(js|css|webmanifest)$/.test(x) && x !== "sw.js")) assert.ok(files.includes(f), `${f} would not work offline`);
  for (const f of files.filter((x) => x.endsWith(".js"))) for (const [, m] of read(f).matchAll(/from "\.\/([^"]+)"/g)) assert.ok(files.includes(m), `${f} needs ${m}`);
});
