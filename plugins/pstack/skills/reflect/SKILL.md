---
name: reflect
description: Spawn three parallel review subagents over the active transcript, surface learnings, and route each to a concrete edit on an existing skill. Use when the user says reflect.
disable-model-invocation: true
---

# Reflect

Mine the current conversation for durable learnings, then route them into skill edits.

Invoke when the user says "reflect" or "/reflect". Skip when the conversation is trivial, off-topic, or already covered by an existing skill the parent followed correctly. One-offs are not learnings.

## 1. Locate the active transcript

Before fanning out, find this conversation's transcript at `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (and `transcript_full.jsonl` when `truncated_fields` appears). `<appDataDir>` is `~/.gemini/antigravity-cli` (CLI), `~/.gemini/antigravity` (App), or `~/.gemini/antigravity-ide` (IDE). Do not glob across unrelated conversations in other workspaces.

To locate subagent transcripts spawned during this conversation, grep `invoke_subagent` in `transcript.jsonl` to collect their conversation IDs, then inspect `<appDataDir>/brain/<subagent-conversation-id>/.system_generated/logs/transcript.jsonl`. If the transcript file is unavailable, pass a tight digest of the session instead.

## 2. Spawn three reviewers in parallel

One turn, three `invoke_subagent` calls with `TypeName: "self"` and distinct `Role` values (`Judgment Reviewer`, `Tooling Reviewer`, `Divergent Reviewer`). Reviewers need MCP access to look up the tickets, chat threads, and observability traces the transcript references, so never pick a subagent type that drops tools.

Each reviewer and the synthesizer name a role line in `~/.gemini/config/rules/pstack-models.md` and a default. Pass the line's `Model` tier (`pro`, `flash`, `flash_lite`, or `inherit`), or the default if the rule or line is missing. Map `auto` or `inherit-parent` to `Model: "inherit"`. If `invoke_subagent` rejects a value, fall back to the default, then `inherit`, and say so.

| Lens | Role line | Default | Prompt template |
|---|---|---|---|
| Judgment | `reflect judgment, divergent, synthesizer` | `pro` | `references/judgment-reviewer.md` |
| Tooling | `reflect tooling` | `flash` | `references/tooling-reviewer.md` |
| Divergent | `reflect judgment, divergent, synthesizer` | `pro` | `references/divergent-reviewer.md` |

Pass each template verbatim, substituting the transcript path or digest where marked. Reviewers return findings in their message back to you.

## 3. Synthesize

One `invoke_subagent` call with `TypeName: "self"`, `Role: "Reflect Synthesizer"`, and `Model` from the `reflect judgment, divergent, synthesizer` line (default `pro`). It spot-verifies citations through MCP, so it needs full tool access. Pass `references/synthesizer.md` verbatim, with each reviewer's full output inlined where marked. It returns an Accepted / Rejected / Backlog list.

## 4. Structural enforcement check

Move any Accepted item that a lint rule, script, metadata flag, or runtime check would enforce more reliably to Backlog. See the **encode-lessons-in-structure** principle skill.

## 5. Apply

Present the synthesizer's full Accepted / Rejected / Backlog output and wait for explicit approval before applying any Accepted edit. The user picks the subset and may redirect routings. Skill changes affect every future agent in the org. Do not auto-apply.

File each Backlog item to your team's devex or backlog tracker without waiting. Only the Accepted list waits for approval.

Never edit a skill under `~/.gemini/config/plugins/`. Before approval, show its destination, `.agents/skills/<skill>/` or `~/.gemini/config/skills/<skill>/`. After approval, copy the skill folder there and edit the copy. The copy's relative links to sibling skills, such as `../how/`, break once it leaves the plugin, so copy only the files the edit needs and rewrite those links to the installed plugin's absolute path. To change a skill wholesale, edit a fork of this repository instead. Never open a PR or push.

Follow each approved row's Routing exactly:

- Trivial existing-skill edit (a one-line bullet, a tightened sentence, a stale fact corrected): the parent does it directly.
- Substantive existing-skill edit (a new section, a new pattern table, more than ~10 lines): follow the built-in `agy-customizations` skill (`docs/skills.md`) and run a draft / test / iterate loop.
- `tune description: <skill path>` (the skill exists but didn't trigger when it should have): tighten the frontmatter `description` with explicit positive and negative triggers per `agy-customizations`.
- `new skill: <kebab-name>`: scaffold the skill directory under `.agents/skills/<kebab-name>/SKILL.md` (or `~/.gemini/config/skills/<kebab-name>/SKILL.md`) following `agy-customizations`.

Run `agy plugin validate` when editing a plugin, and verify every touched `SKILL.md` stays under the 24 KB body limit before declaring done.

## 6. Summarize for the user

Short list, no preamble:

- Edits applied: `<skill path>`. What changed, one line each.
- New skills created: `<skill path>`. One line each (rare).
- Backlog filed to the devex tracker: `<issue title>` (`<tags>`). One line each.
- Dropped: one line per rejected finding + reason from the synthesizer.
