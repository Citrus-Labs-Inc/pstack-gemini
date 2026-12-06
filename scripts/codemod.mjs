#!/usr/bin/env node
// Mechanical Cursor/Claude-to-Antigravity renames. Idempotent: a second run changes nothing.
// Judgment calls (models, subagent tiers, automations, transcripts) stay with a human pass; see PORTING.md.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), "..", "plugins", "pstack");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const skills = readdirSync(join(PLUGIN, "skills")).filter((name) =>
  existsSync(join(PLUGIN, "skills", name, "SKILL.md")),
);
const skillGroup = skills.join("|");

const EDITS = [
  [new RegExp(`/pstack:(${skillGroup})(?![\\w/-])`, "g"), "/$1"],
  [/pstack:(poteto-agent|comment-sicko)/g, "$1"],
  [/\bAskQuestion\b/g, "ask_question"],
  [/\bAskUserQuestion\b/g, "ask_question"],
  [/\bSendMessage\b/g, "send_message"],
  [/`Task`/g, "`invoke_subagent`"],
  [/\bTask (tool|subagent|call)/g, "`invoke_subagent` $1"],
  [/`Agent`/g, "`invoke_subagent`"],
  [/\bAgent (tool|call|spawn|subagent)/g, "`invoke_subagent` $1"],
  [/\bgeneralPurpose\b/g, "self"],
  [/\bgeneral-purpose\b/g, "self"],
  [/~\/\.cursor\/rules\/pstack-models\.mdc/g, "~/.gemini/config/rules/pstack-models.md"],
  [/~\/\.claude\/rules\/pstack-models\.md/g, "~/.gemini/config/rules/pstack-models.md"],
  [/~\/\.claude\/rules\//g, "~/.gemini/config/rules/"],
  [/pstack-models\.mdc/g, "pstack-models.md"],
  [/~\/\.cursor\/skills\//g, "~/.gemini/config/skills/"],
  [/~\/\.claude\/skills\//g, "~/.gemini/config/skills/"],
  [/(?<![~\/])\.cursor\/skills\//g, ".agents/skills/"],
  [/(?<![~\/])\.claude\/skills\//g, ".agents/skills/"],
  [/~\/\.cursor\/plugins\//g, "~/.gemini/config/plugins/"],
  [/~\/\.claude\/plugins\//g, "~/.gemini/config/plugins/"],
  [/\.cursor-plugin\/plugin\.json/g, "plugin.json"],
  [/\.claude-plugin\/plugin\.json/g, "plugin.json"],
  [/`CLAUDE\.md`/g, "`AGENTS.md`"],
  [/\bCLAUDE\.md\b/g, "AGENTS.md"],
  [/`Bash`/g, "`run_command`"],
  [/`Read`/g, "`read_file`"],
  [/`Edit`/g, "`edit_file`"],
  [/`Write`/g, "`write_file`"],
];

let changed = 0;
for (const path of walk(PLUGIN).filter((path) => path.endsWith(".md"))) {
  const before = readFileSync(path, "utf8");
  const after = EDITS.reduce((text, [re, to]) => text.replace(re, to), before);
  if (after !== before) {
    writeFileSync(path, after);
    changed += 1;
    console.log(relative(PLUGIN, path));
  }
}
console.log(`${changed} files changed`);
