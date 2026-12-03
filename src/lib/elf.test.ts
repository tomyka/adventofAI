import { test } from "node:test";
import assert from "node:assert/strict";
import { dayText } from "./elf.ts";

test("the copied prompt keeps a two-word name as written, never declined", () => {
  const t = dayText(1, "Senelis Algirdas");
  assert.match(t, /Mano vardas: Senelis Algirdas\./);
  assert.doesNotMatch(t, /Algirdai/);
});

test("a female elf is called elfė", () => {
  assert.match(dayText(6, "Matas"), /budi elfė AIrida/);
  assert.match(dayText(1, "Matas"), /budi elfas AIdas/);
});

test("the bonus says what it is worth, doubled on the last day", () => {
  assert.match(dayText(1, "Matas"), /Premija \(\+2 taškai\): /);
  assert.match(dayText(24, "Matas"), /Premija \(\+4 taškai\): /);
  assert.doesNotMatch(dayText(1, "Matas"), /Bonus/);
});
