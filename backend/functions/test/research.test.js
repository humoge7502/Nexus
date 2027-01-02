"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { validateSources, parseResearchJson } = require("../lib/ai/research");

test("validateSources accepts http/https URLs and drops invalid URL schemes", () => {
  const out = validateSources([
    { title: "Good source", url: "https://example.org/guide", snippet: "ok" },
    { title: "Bad scheme", url: "javascript:alert(1)" },
    { title: "No title", url: "https://example.org/x" },
    { title: "Plain", url: "not-a-url" },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].url, "https://example.org/guide");
  assert.equal(out[1].title, "Bad scheme");
  assert.equal(out[1].url, undefined);
});

test("parseResearchJson returns explicit parse error rather than empty fallback", () => {
  assert.equal(parseResearchJson("no json here")._parseError, "missing_json_object");
  assert.equal(parseResearchJson("{broken json}")._parseError, "invalid_json");
  assert.equal(parseResearchJson("[1,2]")._parseError, "missing_json_object");
  const ok = parseResearchJson('{"answer":"Use readiness evidence","sources":[]}');
  assert.equal(ok.answer, "Use readiness evidence");
});
