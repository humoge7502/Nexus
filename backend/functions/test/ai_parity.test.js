"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "..", "..");
const worker = fs.readFileSync(path.join(root, "sagitta-ai/src/index.ts"), "utf8");
const firebase = fs.readFileSync(path.join(root, "backend/functions/src/ai/proxy.ts"), "utf8");

test("E-32: both AI backends enforce a single-model allowlist", () => {
  assert.match(firebase, /ALLOWED_MODELS\s*=\s*new Set\(/);
  assert.match(worker, /ALLOWED_MODELS\s*=\s*new Set\(/);
  assert.match(worker, /case "\/deepResearchFn"/);
  assert.match(worker, /reserveServerQuota\(/);
});

test("E-32: worker routes cover the Firebase callable surface", () => {
  for (const route of ["/proxyAI", "/streamAI", "/deepResearchFn", "/leetcodeStats", "/health"]) {
    assert.ok(worker.includes(route), `worker missing route ${route}`);
  }
  assert.match(worker, /model not allowed/i);
});
