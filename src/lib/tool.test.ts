import { test } from "node:test";
import assert from "node:assert/strict";
import { D } from "./content.ts";
import { dayText } from "./elf.ts";
import { taskFor } from "./game.ts";
import { TOOLS, forTool, isAiTool } from "./tool.ts";

const ID = "00000000-0000-0000-0000-00000000000a";
const fields = (d: number, tool: "gemini" | "chatgpt") => {
  const x = taskFor(d, ID, 2026, tool);
  return [x.k, x.r, x.b, x.p];
};

test("a Gemini player gets every task exactly as written (R-36)", () => {
  for (const [i, x] of D.entries()) if (!x.lang) assert.equal(taskFor(i + 1, ID, 2026, "gemini"), x, `day ${i + 1}`);
  assert.equal(forTool("Gemini „+“", "gemini"), "Gemini „+“");
});

test("a ChatGPT player reads ChatGPT everywhere and no Gemini menu path (R-36)", () => {
  for (let d = 1; d <= 24; d++) {
    for (const s of [...fields(d, "chatgpt"), dayText(d, "Matas", ID, 2026, "chatgpt")]) {
      assert.doesNotMatch(s, /Gemini|„Daugiau įrankių“|„Failų įkėlimas“|„Pagalba mokantis“/, `day ${d}`);
      assert.doesNotMatch(s, /\{[^}]*\}/, `day ${d}: stray placeholder`);
    }
  }
  assert.match(fields(1, "chatgpt")[0], /^ChatGPT yra dirbtinio intelekto pokalbių pagalbininkas/);
});

test("the Gemini menu paths turn into plain words for ChatGPT (R-36)", () => {
  assert.match(fields(11, "chatgpt")[0], /\(raskite nuotraukų ir failų įkėlimo mygtuką\)/);
  assert.match(fields(17, "chatgpt")[0], /Jei yra mokymosi pagalbos režimas, gali jį įjungti\./);
  assert.match(fields(21, "chatgpt")[0], /ChatGPT programėlėje įjunk gilios paieškos režimą/);
});

test("the language day still gets the player's language with ChatGPT (R-27, R-36)", () => {
  const t = taskFor(15, ID, 2026, "chatgpt");
  assert.match(t.k, / kalba\. Su ChatGPT išmok 5 žodžius/);
  assert.match(t.p, /^Nemoku .+ kalbos\./);
});

test("the tools have a name and an address, and only two exist (R-36)", () => {
  assert.equal(TOOLS.chatgpt.name, "ChatGPT");
  assert.match(TOOLS.chatgpt.url, /^https:\/\/chatgpt\.com\//);
  assert.equal(isAiTool("gemini") && isAiTool("chatgpt"), true);
  assert.equal(isAiTool("bard"), false);
});
