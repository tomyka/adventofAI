// PreToolUse hook: stop an agent from weakening the checks (copied from tomyka/mychess).
// Blocks Edit/Write on check configuration and Bash commands that modify it or skip
// git hooks. The owner can still edit these files by hand.
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { readInput } from "./read-input.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PROTECTED = [
  /^eslint\.config\.mjs$/,
  /^tsconfig\.json$/,
  /^\.prettierrc\.json$/,
  /^\.prettierignore$/,
  /^scripts\/hooks\//,
  /^\.claude\/settings\.json$/,
  /^\.github\/workflows\//,
  /^\.gitleaks\.toml$/,
];
const PROTECTED_NAMES = [
  "eslint.config",
  "tsconfig.json",
  ".prettierrc",
  ".prettierignore",
  "scripts/hooks",
  ".claude/settings.json",
  ".github/workflows",
  ".gitleaks.toml",
];
const WRITE_COMMAND =
  /^\s*(sudo\s+)?(sed\s.*-i|perl\s.*-i|tee|mv|cp|rm|truncate|chmod|ln|git\s+(checkout|restore|rm|mv))\b/;
const REDIRECT_TARGET = /(?:^|[^0-9&])>{1,2}\s*([^\s&|;]+)/g;
const SCRIPTED_WRITE = /(writeFile|appendFile|open\(.*['"][wa]['"])/;

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `${reason} Check configuration is owned by the owner. Fix the code instead; if a rule seems wrong, stop and explain why to the user.`,
      },
    }),
  );
  process.exit(0);
}

const input = await readInput();
const tool = input.tool_name ?? "";
const ti = input.tool_input ?? {};

if (tool === "Bash") {
  const cmd = String(ti.command ?? "");
  if (/--no-verify\b/.test(cmd)) deny("Skipping git hooks (--no-verify) is not allowed.");
  const mentions = (text) => PROTECTED_NAMES.some((n) => text.includes(n));
  for (const segment of cmd.split(/&&|\|\||;|\||\n/)) {
    if (!mentions(segment)) continue;
    const redirects = [...segment.matchAll(REDIRECT_TARGET)].map((m) => m[1]);
    if (WRITE_COMMAND.test(segment) || SCRIPTED_WRITE.test(segment) || redirects.some(mentions)) {
      deny("This command appears to modify a protected check file.");
    }
  }
  process.exit(0);
}

const target = ti.file_path ?? ti.notebook_path;
if (target) {
  const rel = relative(ROOT, resolve(input.cwd ?? ROOT, target))
    .split(sep)
    .join("/");
  if (!rel.startsWith("..") && PROTECTED.some((p) => p.test(rel))) deny(`"${rel}" is a protected check file.`);
}
process.exit(0);
