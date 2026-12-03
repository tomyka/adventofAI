// PostToolUse hook: after an agent edits a file, format it, auto-fix lint and report what
// is left (copied from tomyka/mychess). Exit code 2 sends the report back to the agent.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { readInput } from "./read-input.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CODE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const bin = (name) => join(ROOT, "node_modules", ".bin", name);
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8" });
  return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

const input = await readInput();
const target = input.tool_input?.file_path;
if (!target) process.exit(0);

const abs = resolve(input.cwd ?? ROOT, target);
const rel = relative(ROOT, abs).split(sep).join("/");
if (rel.startsWith("..") || !existsSync(abs)) process.exit(0);
if (/^(node_modules|\.next|legacy|scripts\/hooks)\//.test(rel)) process.exit(0);

// Formatting is mechanical: just do it.
run(bin("prettier"), ["--write", "--ignore-unknown", "--log-level", "silent", rel]);

if (CODE.test(rel)) {
  const lint = run(bin("eslint"), ["--fix", "--max-warnings", "0", "--no-warn-ignored", rel]);
  if (lint.code !== 0) {
    const lines = lint.out.trim().split("\n");
    process.stderr.write(`ESLint problems in ${rel}:\n${lines.slice(0, 40).join("\n")}\n`);
    process.exit(2);
  }
}
process.exit(0);
