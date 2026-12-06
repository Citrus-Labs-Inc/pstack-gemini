---
name: setup-benny
description: Configure Benny and prepare its triage and repro scheduled tasks. Use when installing Benny or changing its Slack, tracker, repository, routing, control, model, schedule, or budget settings.
disable-model-invocation: true
---

# Set up Benny

Benny ships as a dormant automation pack inside pstack. The plugin manifest exposes only pstack's normal skill root; this file and the two operational files are not slash skills.

The human enters setup by pointing Antigravity at the pack's `FOR_AGENTS.md`. The bootstrap flow copies the whole pack into the target repository, then reads this file directly at `.agents/automations/benny/skills/setup-benny/SKILL.md`.

Benny needs external configuration, two ledger branches, and two scheduled Antigravity tasks (via `/schedule` daemon crons or GitHub Actions `on: schedule` workflows running headless `agy -p`). Read `../../SCHEDULING.md` before step 7.

Do not create or update a scheduled task until the user explicitly asks. Never put a secret value in plugin files, prompts, committed configuration, environment variables, or chat.

## 1. Copy the pack and enable shared pstack skills

Do this before asking for Benny configuration and before creating any schedule.

Ask which repository the tasks will run in. The source pack is the directory containing `FOR_AGENTS.md`. The destination is `<target-repository>/.agents/automations/benny/`.

Merge the entire source pack into the destination:

1. Create the destination when it is absent.
2. Copy every source file to the same relative path.
3. Preserve destination-only files. Never delete unrelated files during install or refresh.
4. Keep user-owned configuration, feature maps, and routing maps outside the destination. Never overwrite them.
5. When an existing source-managed file differs, inspect the diff and merge without discarding local edits. If ownership is ambiguous, stop and ask before replacing it.
6. Verify that the destination contains `FOR_AGENTS.md`, `SCHEDULING.md`, this setup file, both operational files, their references, and the templates.

If this file is already being read from the target destination, treat the copy as complete and run the same verification before continuing.

Ensure pstack is installed in the execution environment via:

```sh
agy plugin install https://github.com/Citrus-Labs-Inc/pstack-gemini/tree/main/plugins/pstack
```

(Or register a checked-in or shared pstack plugin path in the repository's `.agents/plugins.json`.)

Start a fresh session rooted in the target repository. Verify that pstack is active (`agy plugin list`) and that the `SKILL.md` of each of these shared skills is readable from the installed plugin (`~/.gemini/config/plugins/pstack/skills/<name>/SKILL.md` or the repository plugin path):

- `how`
- `why`
- `tdd`
- `unslop`
- `principle-separate-before-serializing-shared-state`
- `principle-minimize-reader-load`
- `principle-guard-the-context-window`
- `principle-sequence-verifiable-units`
- `principle-fix-root-causes`
- `principle-prove-it-works`

pstack skills are explicit-only (`disable-model-invocation: true`), so the operational files read each one as a file. The first readiness run repeats this check inside the scheduled task's environment.

If pstack is missing or any shared dependency is unreadable, stop and explain the failure.

The Benny files are read directly from `.agents/automations/benny/`. Do not add that directory to a plugin manifest, move it under `.agents/skills/`, or expect its `SKILL.md` files to appear in the slash-skill list.

Tell the user that `.agents/automations/benny/`, any `.agents/agents/` templates, and any referenced secret-free configuration must be committed on the default branch before either task is created, because every run checks out that branch. Do not commit them unless the user asks.

Once this check passes, live task prompts may read the committed operational files by their stable repository-relative paths. They must not embed a hardcoded local plugin cache path or copy the file contents.

## 2. Adapt the configuration

Open these copied examples:

- `../../templates/configuration.example.yaml`
- `../reproduce-and-fix-issues/references/feature-map.example.md`

Create user-owned copies outside `.agents/automations/benny/`. These are configuration files, not pack files. Example locations:

- Project config, such as `.agents/benny/configuration.yaml`
- Project feature map, such as `.agents/benny/feature-map.md`
- Project routing map, such as `.agents/benny/routing.md`

A scheduled run sees only what is committed in its repository checkout, so user-scoped copies under the home directory do not reach CI runners.

Fill one feature-map section for every user-facing feature the task may reproduce. Keep it at the user point of view. Do not freeze implementation details or current code paths in the map.

Do not edit the copied examples. Pack refreshes may update source-managed files after conflict review, but they must never touch the user-owned copies.

Prefer committed, secret-free files in the target repository, because a fresh clone must read them. Otherwise paraphrase the required values into the live prompt. Reference a repository file only after you confirm it is committed on the branch the task clones.

Use stable repository-relative paths for committed pack and configuration files. Never reference the plugin source directory from a live task.

## 3. Fill the required choices

Ask for or confirm:

- Source Slack channel ID
- Optional operations or status channel ID
- Repository URL and default branch
- Triage identity or Slack user ID
- Issue tracker type, team, project, labels, and intake status
- Tracker MCP connector, or `gh api` for GitHub Issues
- Optional routing map path
- Required control skill name
- Required user-facing feature-map path
- Status emoji strings
- Pull request URL format
- Cron schedule for each task, hourly or slower
- Ledger branch for each task and the initial `start_after_ts`
- Verdict, follow-up, rejection, repro, and fix budgets
- Model for triage and repro (`agy models`), and subagent tier (`pro`, `flash`, `flash_lite`, or `inherit`) for `benny-coder` and `benny-reader`

Set each wait window to at least one schedule interval. A window shorter than the interval closes before the next run can look.

The source channel, triage identity, repository, tracker adapter, control skill, and feature map must be explicit. Fail setup if any required value stays ambiguous.

Use pstack's `unslop` skill on the final task names, descriptions, and prompts before saving them.

## 4. Check integration capabilities

Scheduled tasks reach Slack and the tracker through MCP connectors configured for the task (`.agents/mcp_config.json` or `~/.gemini/config/mcp_config.json`). Connector actions run as the Slack and tracker accounts authenticated to those MCP servers. Use a dedicated Slack account or bot for the triage identity.

The triage task needs:

- A Slack MCP connector that reads paginated history of the configured source channel and its threads
- Thread-reply access in that channel
- Attachment metadata and file download access when reports include media
- Search, read, create, and update access through the configured issue-tracker connector or `gh api`
- Push access to its ledger branch

The repro task needs:

- Read access to the source thread
- Thread-reply access in the source channel
- Optional post and edit access in the configured operations channel
- Repository read and history access
- Draft pull request creation through `gh api repos/{owner}/{repo}/pulls` (or `gh pr create --draft`)
- Push access to its ledger branch and to fix branches under `repository.fix_branch_prefix`
- The configured control-adapter skill, able to run unattended in the task's execution environment

If the owner has no Slack connector with these actions, stop. Benny cannot run without one. `../../SCHEDULING.md` describes what an issue-intake variant would need, and it is not covered here.

Prefer the configured Slack MCP actions for reads and posts. Keep any optional Slack bot token in the runner's secret store (such as GitHub Actions secrets or Antigravity MCP credential variables), never in committed files or chat.

Subagents must never receive Slack credentials or MCP connectors, so Benny delegates only to the two custom agent definitions in this pack's `templates/`. Both set `inheritMcp: false`. `benny-reader.md` allows only `read_file` and `send_message`, for read-only analysis and media review. `benny-coder.md` adds `edit_file` and `write_file`, for one scoped fix-phase edit. Neither names a Slack connector tool, `run_command`, `search_web`, or `invoke_subagent`. If the user wants delegated workers, copy both to the target repository's `.agents/agents/`, set `benny-reader.md`'s `model` from `models.media_review` and `benny-coder.md`'s from `models.code`, keep `inheritMcp: false`, and never add extra tools. Without them, the coordinator does the work.

Do not use undocumented integration endpoints.

## 5. Prepare the routing map

If the user wants reroutes or owner pings:

1. Copy `../triage-issue-reports/references/routing.example.md` outside `.agents/automations/benny/`.
2. Replace every placeholder with public or organization-local values.
3. Keep owner pings off by default.
4. Allow a ping only for a configured feature owner or a confirmed likely regression author.

If no routing map is configured, triage may classify a report but must not guess a destination or owner.

## 6. Verify the control adapter

Read `../reproduce-and-fix-issues/references/control-adapter.md` and the user's completed feature map.

Confirm that the named skill can:

- Bring up the target app
- Navigate every mapped feature through the real UI
- Exercise mapped states through declared adapter actions
- Inspect state without forcing the result
- Capture screenshots
- Start and stop a recording
- Clean up its processes and temporary data

It must do all of this inside the task's unattended execution environment. If the target app cannot run there, route the task to a self-hosted runner that can run it, or leave the repro task off.

If any capability is missing, leave the repro task off. It must fail closed rather than claim a reproduction it did not perform.

## 7. Prepare the live scheduled tasks

Ask whether this is first-time creation or configuration of existing tasks.

Read `../../FOR_AGENTS.md` from the copied pack as the primary user-intent source for either path. Use it to understand the two schedules, connectors, instructions, outcomes, and shared rules.

### Ledger branches

Before creating a task, create its ledger branch from the template in `../../SCHEDULING.md`, with `mode` set to `readiness`, the configured `source_channel_id`, `start_after_ts`, and the authorized test report's `readiness_root_ts`. Push it without force. Do this only when the user asks. If the branch already exists, read it and keep its `reports`. Never reset it.

### First-time creation

Create one task at a time (either an Antigravity `/schedule` cron or a GitHub Actions `on: schedule` workflow running `agy -p`).

For each task:

1. Read the matching copied prompt template as secondary internal source material.
2. Turn `FOR_AGENTS.md`, the finished Benny configuration, and the template intent into a complete, self-contained prompt.
3. Tell the prompt to read `.agents/automations/benny/SCHEDULING.md` and follow its exact committed operational file under `.agents/automations/benny/`.
4. Use the stable repository-relative path, not a local plugin source path. Do not copy the operational file contents into the prompt.
5. Configure the schedule with the name, prompt, cron expression, target repository, model, and restricted tool/MCP configuration.
6. Confirm that the copied pack and any referenced configuration files are committed on the branch the task checks out.
7. Run the readiness test for this task before creating the next one.

Use this complete triage intent, filled from configuration:

- Name `benny-triage`.
- Read `.agents/automations/benny/SCHEDULING.md`, then read and follow `.agents/automations/benny/skills/triage-issue-reports/SKILL.md` for each selected report.
- Run on the configured triage cron, hourly or slower.
- Discover new top-level reports in the configured source Slack channel through the Slack connector.
- Keep state in the configured triage ledger branch.
- Read the report's thread and reply only inside it.
- Use the configured issue-tracker connector or `gh api`.
- Classify, inspect evidence, trace cause, dedupe, and create only clear new bugs.
- End one thread-only verdict with the configured `[benny:bug]`, `[benny:performance]`, or `[benny:other]` marker and optional tracker URL.
- Never post a source-channel root message.

After the triage task passes its readiness test, use this complete repro and fix intent:

- Name `benny-reproduce`.
- Read `.agents/automations/benny/SCHEDULING.md`, then read and follow `.agents/automations/benny/skills/reproduce-and-fix-issues/SKILL.md` for each selected report.
- Run on the configured repro cron, offset from triage.
- Discover the same new top-level reports in the configured source Slack channel.
- Keep state in the configured repro ledger branch.
- Use the configured repository and default branch.
- Read the source thread and reply only inside it.
- Include draft pull request creation through `gh api` and the configured tracker, control-adapter, and feature-map requirements. Paraphrase mapped user paths and states unless the feature map is committed on the branch the task clones.
- Wait across runs for a trusted triage marker before acting.
- Reproduce the exact symptom twice through the mapped real UI and capture evidence.
- Verify an existing fix without authoring over it.
- Attempt an optional bounded fix only after confirmed repro, then open a draft pull request when proof and checks pass.
- Never post a source-channel root message.

### Existing tasks

Inspect existing scheduled tasks (`manage_task` / `/schedule`, or the repository's `.github/workflows/` files). Do not create replacements or duplicates.

Finish configuration, routing, control-adapter, feature-map, and ledger validation. Then give the user this concise checklist before applying updates:

For the existing triage task, update:

- Name and prompt
- Direct instruction to read `.agents/automations/benny/SCHEDULING.md` and `.agents/automations/benny/skills/triage-issue-reports/SKILL.md`
- Cron schedule
- Target repository and execution environment
- Slack connector with history read and thread reply
- Issue-tracker connector
- Triage ledger branch
- Paraphrased triage instructions, thread-only rule, and Benny verdict markers

For the existing repro task, update:

- Name and prompt
- Direct instruction to read `.agents/automations/benny/SCHEDULING.md` and `.agents/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`
- Cron schedule
- Target repository, default branch, and execution environment
- Slack connector with history read and thread reply
- Draft pull request creation through `gh api`
- Tracker, control-adapter, and feature-map requirements
- Repro ledger branch
- Paraphrased marker wait, evidence, verification, and bounded-fix instructions

### Creation boundary

Create and change scheduled tasks only through `/schedule` or reviewed GitHub Actions workflow PRs. Never call undocumented endpoints.

Do not set either ledger's `mode` to `live` until the thread-safety test passes.

## 8. Test thread safety

Use a test channel or a harmless test report the user explicitly authorized. Trigger a manual run while the ledger's `mode` is `readiness`.

Before testing, confirm that `.agents/automations/benny/`, any `.agents/agents/` templates, and every referenced secret-free configuration file are committed on the branch the task checks out. Confirm that both live prompts point at `SCHEDULING.md` and their exact committed operational files, and that both ledger branches exist. If any check fails, stop. Tell the user that the task cannot go live yet.

Read each run's transcript (`<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` or the GitHub Actions job log). A green exit status means only that the process finished, not that the work succeeded.

Verify:

1. Triage stores the root `thread_ts` and posts exactly one verdict as a reply.
2. The verdict contains one configured marker.
3. Repro accepts the marker only from the configured triage identity.
4. Repro keeps the same immutable source coordinates.
5. No source-channel root message appears.
6. A delegated worker cannot use any Slack write action.
7. Missing coordinates, a deleted parent, or a failed preflight produces no post and no tracker issue.

Then run the duplicate and recovery checks in `../../SCHEDULING.md#readiness-test`.

Set `mode` to `live` in each ledger only after all seven checks and every readiness check pass, and only when the user asks.
