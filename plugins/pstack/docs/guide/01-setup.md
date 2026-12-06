# Set up pstack

In this page you install the plugin, pick which models pstack uses, and run your first task. Setup is one command plus a short conversation.

## Install the plugin

From your terminal, run:

```text
agy plugin install https://github.com/Citrus-Labs-Inc/pstack-gemini/tree/main/plugins/pstack
```

Antigravity installs the plugin into `~/.gemini/config/plugins/pstack/` and registers every skill directly as a slash command, such as `/setup-pstack` and `/poteto-mode`. Verify with `agy plugin list`.

## Pick your models

Run:

```text
/setup-pstack
```

[`/setup-pstack`](../../skills/setup-pstack/SKILL.md) detects your available subagent model tiers, asks for a budget, shows you each role (code delegates, judgment, the review panels), and asks what you want. Answer the questions. It writes `~/.gemini/config/rules/pstack-models.md` with `trigger: always_on` frontmatter so Antigravity loads it into every new session and every pstack skill reads it.

The rule covers the subagents pstack spawns. Your main session runs on the model and effort you pick with `/model` and `/effort`.

The defaults pair `pro` for judgment/prose/hardest tasks with `flash` for routine code and workers (`large` budget). `unlimited` runs `pro` everywhere, `medium` inherits the parent session's model for code playbooks, and `small` shifts roles down to `flash` and `flash_lite` to spend fewer tokens.

You only override what you care about. A role with no line in the rule keeps the skill's default. To restore a default, delete that role's line. A rerun of `/setup-pstack` keeps any role whose model differs from the default. When a default changes, a rule written before the change still pins the old default, so delete those role lines, or delete the file, then run `/setup-pstack` again.

You might be wondering how to keep a role on the model you pick with `/model`. Set the role to `inherit-parent` or `auto` and pstack omits the subagent `model` field, so the subagent inherits your session's model. Both values mean the same thing, and neither is a model name. For a panel role the value is a list, and one subagent runs per entry, so the list length sets the panel size. Setup also configures `swarm workers`, the default model for every `/swarm` worker unless a race names a model for each arm.

## Accept the verification offers, or don't

At the end of setup, `/setup-pstack` looks for a way to prove app behavior in your project, either a `verify-*` skill or an existing harness. If it finds neither, it offers once to generate one with [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md).

Say yes and it writes `.agents/skills/verify-<app>/`, a project-local skill that teaches agents to drive your app the way a user does. It proves the skill works once before handing it over. Say no and setup moves on. You can run `/create-verification-skill` yourself any time. [Verify and ship](./06-verify-and-ship.md#create-a-project-verification-skill) covers it in depth.

If you're new to pstack, say yes. An agent that can check its own work keeps going until the check passes. An agent that can't hands every result back to you to check by hand. Of everything in this guide, the verification skill pays off the most.

Then setup offers once to generate a formal verification skill with [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md), unless the project already has one. Tests check the cases someone thought to write. A formal verification skill checks one key property of your code, such as "a job never runs twice at once", in every case within a stated scope. Say yes when your code has concurrency, retries, a state machine, or a parser, where a bug is costly and tests rarely reach the case that breaks. Otherwise say no, and run it later if that changes. [Verify and ship](./06-verify-and-ship.md#prove-a-property-with-a-formal-verification-skill) covers it.

After setup, start a new session. Antigravity loads the `always_on` model rule when a session starts.

## Keep the cost in check

pstack spends extra tokens on subagents and review panels. That's the price of the rigor. To spend fewer:

- Rerun `/setup-pstack` and pick a smaller reasoning budget or cheaper models. A strong model in the main session with cheaper, faster models in the code roles is a good split.
- Set a role to `auto` or `inherit-parent` so it runs on the session's own model, the one `/model` sets.
- Shorten a panel list. Each entry runs one subagent.
- Save `/poteto-mode` for work that needs rigor. A small, obvious edit doesn't.

## Run your first task

Pick something real but small, and describe it the way you'd describe it to a colleague:

```text
/poteto-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

Watch the todo list. Its first items are the matched playbook's steps copied in, the Feature playbook for this prompt. If `/poteto-mode` skips a step, the step stays in the list with `skip: <reason>`, so you can see what it chose not to do.

From here you can type normal follow-ups. Once you type `/poteto-mode`, the skill stays in the conversation on later turns, and a new session starts without it. To keep the mode on in every session, add a line like this to the project's `AGENTS.md`, or to `~/.gemini/AGENTS.md` for every project:

```markdown
Work in poteto-mode. At the start of each task, read and follow `~/.gemini/config/plugins/pstack/skills/poteto-mode/SKILL.md`.
```

pstack skills run only when you type them (`disable-model-invocation: true`), so this line tells the agent to read the skill file directly.

Next: [Route work through `/poteto-mode`](./02-poteto-mode.md).
