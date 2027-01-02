"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { validateSources, parseResearchJson } = require("../lib/ai/research");

test("validateSources keeps titled sources and strips non-http(s) URLs", () => {
  const out = validateSources([
    { title: "Good source", url: "https://example.org/guide", snippet: "ok" },
    { title: "Bad scheme", url: "javascript:alert(1)" },
    { title: "No url at all" },
    { title: "Plain", url: "not-a-url" },
    { title: "", url: "https://example.org/x" },
    null,
    "not-an-object",
  ]);
  // Five titled entries survive; the empty-title entry and the non-objects are dropped.
  assert.equal(out.length, 4);
  assert.deepEqual(
    out.map((s) => s.title),
    ["Good source", "Bad scheme", "No url at all", "Plain"],
  );
  assert.equal(out[0].url, "https://example.org/guide");
  assert.equal(out[0].snippet, "ok");
  // Invalid/missing URLs are stripped, not passed through.
  assert.equal(out[1].url, undefined);
  assert.equal(out[2].url, undefined);
  assert.equal(out[3].url, undefined);
  assert.equal(JSON.stringify(out).includes("javascript:"), false);
  assert.equal(JSON.stringify(out).includes("not-a-url"), false);
});

test("validateSources caps the list at six entries", () => {
  const many = Array.from({ length: 10 }, (_, i) => ({ title: `Source ${i}`, url: "https://example.org/x" }));
  assert.equal(validateSources(many).length, 6);
});

test("validateSources rejects non-array input", () => {
  assert.deepEqual(validateSources(null), []);
  assert.deepEqual(validateSources(undefined), []);
  assert.deepEqual(validateSources({ title: "x" }), []);
});

test("parseResearchJson returns explicit parse error rather than empty fallback", () => {
  assert.equal(parseResearchJson("no json here")._parseError, "missing_json_object");
  assert.equal(parseResearchJson("{broken json}")._parseError, "invalid_json");
  assert.equal(parseResearchJson("[1,2]")._parseError, "missing_json_object");
  const ok = parseResearchJson('{"answer":"Use readiness evidence","sources":[]}');
  assert.equal(ok.answer, "Use readiness evidence");
  assert.equal(ok._parseError, undefined);
});

test("parseResearchJson strips markdown fences before parsing", () => {
  const fenced = '```json\n{"answer":"fenced answer","usedLiveSearch":false}\n```';
  const parsed = parseResearchJson(fenced);
  assert.equal(parsed.answer, "fenced answer");
  assert.equal(parsed.usedLiveSearch, false);
});
