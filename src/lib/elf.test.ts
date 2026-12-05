import { test } from "node:test";
import assert from "node:assert/strict";
import { dayText } from "./elf.ts";
import { hasBlanks } from "./blanks.ts";
import { languageFor } from "./game.ts";
import { D } from "./content.ts";

const ID = "00000000-0000-0000-0000-00000000000a";
const text = (d: number, name = "Matas") => dayText(d, name, ID, 2026);

test("the copied prompt keeps a two-word name as written, never declined", () => {
  const t = text(1, "Senelis Algirdas");
  assert.match(t, /Mano vardas: Senelis Algirdas\./);
  assert.doesNotMatch(t, /Algirdai/);
});

test("a female elf is called elfė", () => {
  assert.match(text(6), /budi elfė AIrida/);
  assert.match(text(1), /budi elfas AIdas/);
});

test("the bonus says what it is worth, doubled on the last day", () => {
  assert.match(text(6), /Premija \(\+2 taškai\): /);
  assert.match(text(24), /Premija \(\+4 taškai\): /);
  assert.doesNotMatch(text(6), /Bonus/);
});

test("days 1 to 5 are not scored, so their text has no hand-in and no bonus (R-34)", () => {
  for (const d of [1, 2, 3, 4, 5]) {
    assert.doesNotMatch(text(d), /Premija|Ką reikia pateikti/, `day ${d}`);
    assert.match(text(d), /Užduotis: .+\n\nPirmoji mano žinutė: /, `day ${d}`);
  }
  assert.match(text(6), /Ką reikia pateikti: /);
});

test("the language day names the player's own language everywhere, with no placeholder left (R-27)", () => {
  const day = D.findIndex((x) => x.lang) + 1;
  const t = text(day);
  const l = languageFor(ID, 2026);
  assert.match(t, new RegExp(`${l} kalba\\.`));
  assert.match(t, new RegExp(`Nemoku ${l} kalbos\\.`));
  assert.doesNotMatch(t, /[{}]/);
});

test("a copied message with holes is flagged, and only those (#30)", () => {
  for (const [i, x] of D.entries()) assert.equal(hasBlanks(text(i + 1)), /\(čia /.test(x.p), `day ${i + 1}`);
  assert.equal(hasBlanks("Esu (čia parašyk, kas esi) ir noriu"), true);
  assert.equal(hasBlanks("Žaisk (be vardo) ir sėkmės"), false);
});
