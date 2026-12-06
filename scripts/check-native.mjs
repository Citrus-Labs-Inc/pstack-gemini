#!/usr/bin/env node
// Fails while the plugin still speaks Cursor or Claude Code, has dangling links,
// mismatches skill names, or exceeds Antigravity's SKILL.md body budget.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN = join(ROOT, "plugins", "pstack");
const ALLOW = JSON.parse(readFileSync(join(ROOT, "scripts", "native-allowlist.json"), "utf8"));
const TEXT = /\.(md|mdc|json|ya?ml|sh|mjs|ts|tsv)$/;
const MAX_SKILL_BODY_BYTES = 24000;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === ".DS_Store") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const files = walk(PLUGIN).map((path) => relative(PLUGIN, path));
const skills = readdirSync(join(PLUGIN, "skills")).filter((name) =>
  existsSync(join(PLUGIN, "skills", name, "SKILL.md")),
);

const RULES = [
  { re: /(?<![a-z])cursor(?![a-z])/i, fix: "Antigravity name, or an allowlisted attribution" },
  { re: /(?<![a-z])claude(?![a-z])/i, fix: "Antigravity name, or an allowlisted attribution" },
  { re: /\banthropic\b/i, fix: "Antigravity equivalent" },
  { re: /`Task`|\bTask (tool|subagent|call)/, fix: "`invoke_subagent` or `run_workflow`" },
  { re: /`Agent`|\bAgent (tool|call|spawn|subagent)/, fix: "`invoke_subagent`" },
  { re: /\bAskQuestion\b|\bAskUserQuestion\b/, fix: "`ask_question`" },
  { re: /\bSendMessage\b/, fix: "`send_message`" },
  { re: /\b(TaskCreate|TaskUpdate|TodoWrite)\b/, fix: "`update_steps`" },
  { re: /\bToolSearch\b/, fix: "direct tool list or `agy mcp list`" },
  { re: /\bsubagent_type\b|generalPurpose|general-purpose/, fix: '`TypeName: "self"`, `"research"`, `"poteto-agent"`, or `"comment-sicko"`' },
  { re: /readonly: (true|false)/, fix: '`TypeName: "research"` or `"self"` with read-only instructions' },
  { re: /environment: "(cloud|local)"|cloud_base_branch|isolation:\s*"worktree"/, fix: '`Workspace: "branch"` or `"share"`' },
  { re: /run_in_background/, fix: "omit; `invoke_subagent` always runs in the background" },
  { re: /file_attachments/, fix: "paths listed in `Prompt`" },
  { re: /\b(claude-[a-z]+-\d|grok-\d|gpt-\d|composer-\d)\b/i, fix: "`pro`, `flash`, `flash_lite`, or `inherit`" },
  { re: /(?<![a-zA-Z0-9_-])(opus|sonnet|haiku|fable)(?![a-zA-Z0-9_-])/, fix: "`pro`, `flash`, `flash_lite`, or `inherit`" },
  { re: /\.mdc\b|always-applied rule/, fix: "`AGENTS.md` or `~/.gemini/config/rules/*.md` with `trigger: always_on`" },
  { re: /agent-transcripts/, fix: "`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`" },
  { re: /Bugbot|[Aa]utomations? (routine|run)|cloud agent|built-in PR tool|SendToUser|update_state/, fix: "an Antigravity equivalent or an explicit skip" },
  { re: /docs\/harness/, fix: "nothing; the port is native" },
  { re: /fast or standard speed|`origin pr|command -v origin/, fix: "model tier only, and `gh` as the only forge" },
  { re: /\bdeslop\b|control-(ui|cli)\b|\/simplify\b|\/code-review\b/, fix: "direct simplification pass, `/browser`, or the project `.agents/skills/verify-<app>/` skill" },
  { re: /\/pstack:/, fix: "`/<skill-name>` (Antigravity does not use `/pstack:` prefix)" },
  { re: /pstack:(poteto-agent|comment-sicko)/, fix: "`poteto-agent` or `comment-sicko`" },
  { re: /`Bash`|`Grep`|`Glob`|`Skill` tool/, fix: "`run_command`, `read_file`, or direct `SKILL.md` read" },
  { re: /(?<![\w/-])\/loop\b/, fix: "the `schedule` tool or `/schedule`" },
  { re: /ScriptedAlchemy\/pstack-claude/, fix: "`Citrus-Labs-Inc/pstack-gemini`" },
];

const allowed = (path, line) => ALLOW.some((entry) => path.startsWith(entry.path) && line.includes(entry.text));
const findings = [];

for (const path of files.filter((path) => TEXT.test(path))) {
  const lines = readFileSync(join(PLUGIN, path), "utf8").split("\n");
  lines.forEach((line, index) => {
    for (const { re, fix } of RULES) {
      const match = line.match(re);
      if (match && !allowed(path, line)) findings.push(`${path}:${index + 1} ${JSON.stringify(match[0])} -> ${fix}`);
    }
  });
}

const LINK = /\]\(([^)\s]+)\)/g;
for (const path of files.filter((path) => path.endsWith(".md"))) {
  for (const [, href] of readFileSync(join(PLUGIN, path), "utf8").matchAll(LINK)) {
    const target = href.replace(/[#?].*/, "");
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const resolved = posix.join(posix.dirname(path), target);
    if (!existsSync(join(PLUGIN, resolved))) findings.push(`${path} links to missing ${href}`);
  }
}

for (const skill of skills) {
  const text = readFileSync(join(PLUGIN, "skills", skill, "SKILL.md"), "utf8");
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const fm = fmMatch?.[1] ?? "";
  const name = fm.match(/^name:\s*["']?([^"'\n]+)/m)?.[1].trim();
  if (name !== skill) findings.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name)}, not ${skill}`);
  if (/^paths:/m.test(fm)) findings.push(`skills/${skill}/SKILL.md has unsupported frontmatter key "paths"`);
  const body = fmMatch ? text.slice(fmMatch[0].length) : text;
  const bodyBytes = Buffer.byteLength(body, "utf8");
  if (bodyBytes > MAX_SKILL_BODY_BYTES) {
    findings.push(`skills/${skill}/SKILL.md body is ${bodyBytes} bytes (> ${MAX_SKILL_BODY_BYTES} byte Antigravity limit)`);
  }
}

const manifestPath = join(PLUGIN, "plugin.json");
if (!existsSync(manifestPath)) {
  findings.push("missing plugins/pstack/plugin.json");
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.name !== "pstack") findings.push(`plugin.json name is ${JSON.stringify(manifest.name)}, expected "pstack"`);
  if (manifest.logo && !existsSync(join(PLUGIN, manifest.logo))) {
    findings.push(`plugin.json logo missing: ${manifest.logo}`);
  }
}

for (const finding of findings) console.log(`FAIL ${finding}`);
console.log(findings.length ? `${findings.length} findings` : `native: ${files.length} files, ${skills.length} skills, 0 findings`);
process.exit(findings.length ? 1 : 0);
