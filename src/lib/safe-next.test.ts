import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "./safe-next.ts";

const O = "https://calendar.example";

test("safeNext keeps a path on this site with its query", () => {
  assert.equal(safeNext("/diena/3?x=1", O), "/diena/3?x=1");
  assert.equal(safeNext("/admin?d=2#d2", O), "/admin?d=2");
  assert.equal(safeNext(`${O}/taisykles`, O), "/taisykles");
});

test("safeNext sends every other origin home", () => {
  for (const n of [
    "//evil.example",
    "/\\evil.example",
    "https://evil.example/x",
    "javascript:alert(1)",
    "http://calendar.example/",
  ])
    assert.equal(safeNext(n, O), "/", n);
});

test("safeNext without a target goes home", () => {
  assert.equal(safeNext(null, O), "/");
  assert.equal(safeNext("", O), "/");
});
