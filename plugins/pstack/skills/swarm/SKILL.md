---
name: swarm
description: "Fan out N parallel workers, drain them, and return one report. Use for /swarm fan-outs, 'swarm this', or parallel coverage, races, gauntlets, and exploration."
disable-model-invocation: true
---

# Swarm

## Start

Open a step checklist with `update_steps` (one entry per phase) before launching anything.

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape. Partition into slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Pick the worker tier from the `swarm workers` line in `~/.gemini/config/rules/pstack-models.md`. If the rule or that line is missing, use `flash`. Pass it as `Model` on `invoke_subagent` (or `model` in `run_workflow`). For `auto` or `inherit-parent`, pass `Model: "inherit"` so the workers run on the parent session's model. If `invoke_subagent` rejects a value, fall back to `flash`, then `inherit`, and say so. For a model race across specific Gemini models (such as `gemini-4-neon-xhigh` vs `gemini-4-carbon-high`), name each arm's model up front.
4. Give each worker its own writable output when it writes. When workers verify or measure commits, each brief names the exact SHAs. A measurement brief also names the method (sample count, what one sample is, order). The worker records both in its result.

## Phase B: Fan out

Spawn all N workers in one turn with `invoke_subagent` (`TypeName: "self"`, `Workspace: "branch"`, distinct `Role` per worker, and the step 3 `Model` tier) — or orchestrate larger structured fan-outs with `run_workflow` (`parallel(items, lambda x: agent(..., type_name="self", workspace="branch", model=...))`). Subagents run asynchronously in the background and message you when done. Use `Workspace: "inherit"` only when the worker needs the parent's checkout itself, such as its uncommitted changes or a running process.

A branched workspace starts from the current repository state. When a worker must start from another pushed branch or a commit, name it in the brief and tell the worker to check it out first.

Every brief stands alone. Include the goal, scope, exact slice or race arm, how to verify, and what to report. Reports use `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect reports `ISSUES` and lists every issue it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it.

## Phase C: Aggregate

Read the terminal results. Drop a result that does not record the SHAs and method its brief names, and respawn that worker once. After a second miss, record a gap. A gap does not count as a pass. For coverage, every required slice needs a result. For a race, apply the selection rule declared up front. Use first pass, rank all, or best-of. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated in-chat report with a result table, issue one-liners, gaps or dropouts, and the race rule when used.
