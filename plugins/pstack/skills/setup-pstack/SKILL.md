---
name: setup-pstack
description: Configure which Antigravity subagent model tiers pstack uses per role and at what budget. Detects available tiers and writes a global rule in ~/.gemini/config/rules/ that overrides the skill defaults. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
disable-model-invocation: true
---

# Setup pstack

Write `~/.gemini/config/rules/pstack-models.md`, a global `always_on` rule that every new Antigravity session loads, to set pstack's subagent model tier per role.

## Steps

### 1. Detect available model tiers

Inspect the `invoke_subagent` tool's `Model` enum in this session (`inherit`, `pro`, `flash`, `flash_lite`). That schema is the dependable source for subagent spawns. Optionally run `agy models` to see the full list of session models available for `/model` and `/effort`. Never write a tier you have not confirmed is in `invoke_subagent`'s schema. The aliases `inherit-parent` and `auto` are always valid and map to `Model: "inherit"`.

### 2. Load current state

The default role mapping is the rule shape shown in step 5 below. If `~/.gemini/config/rules/pstack-models.md` already exists, read it and treat its `# budget` line and its role values as the current choices. Otherwise start from those defaults. A line whose role is not in step 5, such as `how critics`, is from a retired role. Drop it.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Prefer `ask_question` over free text. Offer these four options with these exact labels, and name the current budget when the rule records one. With no rule, say that `large` matches the skill defaults.

- `unlimited (pro everywhere)`
- `large (pro judgment, flash workers)`
- `medium (inherit code, flash workers)`
- `small (flash judgment, flash_lite workers)`

Note that session-level reasoning effort is set separately in Antigravity with `/effort` (`low`, `medium`, `high`, `xhigh`, `max`) or `agy --effort`, and session model with `/model` or `agy --model`.

**(b) Apply it.** Build the working table from the skill defaults, and on a re-run keep any role the user explicitly customized by tier, list, or alias (`inherit-parent`, `auto`). Valid subagent tiers on the ladder are `pro` > `inherit` > `flash` > `flash_lite`.
- `unlimited` sets every real single-role value to `pro` and pairs panels as `pro, inherit` (or `pro, flash` when the parent runs `pro`).
- `large` keeps the skill defaults (`pro` for judgment, prose, hardest tasks, explainers, and synthesizers; `flash` for fast code, explorers, investigators, tooling, and swarm workers; `pro, flash` for panels).
- `medium` sets code playbooks (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`) to `inherit`, keeps `pro` for judgment/hardest/synthesizers, and keeps `flash` for explorers, investigators, tooling, and swarm workers.
- `small` maps `pro` roles to `flash` and `flash` roles to `flash_lite`, and pairs panels as `flash, flash_lite`.

If a tier is not in the detected `invoke_subagent` `Model` enum, use the closest detected tier or mark the role as needing a choice. `inherit-parent` and `auto` do not change.

**(c) Show the roles and confirm.** Show every role with its value, marking any tier not in the detected set as needing a choice. Also list each line step 2 dropped. Ask whether to accept as-is or change specific roles, offering the detected tiers (`pro`, `flash`, `flash_lite`, `inherit`) plus `inherit-parent` and `auto` as the options. Prefer `ask_question` over free text. For panel roles (`arena runners`, `architect runners`, `interrogate reviewers`) the value is a list, and one subagent runs per entry, alias entries included, so the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge. It tries only values naming a tier distinct from the parent's or winning arm's tier, in list order, so order it by preference. An `inherit-parent`, `auto`, or `inherit` value never cross-judges. `swarm workers` is the default tier for every worker unless a race or comparison assigns another tier per arm.

### 4. Validate

Every real value written must name a detected `invoke_subagent` `Model` tier (`pro`, `flash`, `flash_lite`, `inherit`). `inherit-parent` and `auto` always pass. If a chosen value is not valid, stop and ask again.

### 5. Write the rule

Write `~/.gemini/config/rules/pstack-models.md` **with YAML frontmatter** (`trigger: always_on` is required so Antigravity loads the rule into every session; rules in `rules/` without valid frontmatter are silently ignored), the comment lines below, a `# budget` line with the chosen label, and one role value per line, using the same labels poteto-mode uses. Overwrite the whole file so re-runs stay idempotent. Keep the role lines in this file only. Do not copy them into `AGENTS.md` or `GEMINI.md`. Shape:

```markdown
---
trigger: always_on
description: pstack subagent model tier configuration per role
---
# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# Each value is an Antigravity `invoke_subagent` `Model` tier: `pro`, `flash`, `flash_lite`, or `inherit`.
# A value of `inherit-parent` or `auto` passes `Model: "inherit"` (uses the parent session's model). Alias entries in a panel list still count toward its fan-out.
# Set session model and reasoning effort with `/model` and `/effort` (or `agy --model` / `agy --effort`).
# budget: large (pro judgment, flash workers)
feature, refactoring: flash
bug-fix: flash
perf-issue: flash
hillclimb: flash
judgment and prose: pro
hardest tasks: pro
how explorer: flash
how explainer: pro
why investigators: flash
why synthesizer: pro
reflect tooling: flash
reflect judgment, divergent, synthesizer: pro
arena runners: pro, flash
arena cross-judge pool: pro, flash
swarm workers: flash
architect runners: pro, flash
interrogate reviewers: pro, flash
```

### 6. Confirm

Tell the user the rule was written to `~/.gemini/config/rules/pstack-models.md` and that it applies to new sessions. Re-running `/setup-pstack` updates it.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a project `verify` or `verify-*` skill under `.agents/skills/`, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, read and follow the [**create-verification-skill**](../create-verification-skill/SKILL.md) skill. On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, read and follow the [**create-formal-verification-skill**](../create-formal-verification-skill/SKILL.md) skill. On no, move on without pushing.
