# pstack for Antigravity (Gemini)

An Antigravity-native port of [Lauren Tan's pstack](https://github.com/cursor/plugins/tree/main/pstack), modeled on Zack Jackson's [pstack-claude](https://github.com/ScriptedAlchemy/pstack-claude) and [pstack-codex](https://github.com/ScriptedAlchemy/pstack-codex) ports. It keeps pstack's skills, playbooks, principles, and agent personas, and rewrites their runtime instructions for Google Antigravity (`agy` CLI, Antigravity App, and Antigravity IDE): `invoke_subagent`, `run_workflow`, `ask_question`, `update_steps`, `send_message`, `schedule`, `/<skill>` slash commands, `.agents/` and `~/.gemini/config/` paths, and Antigravity's subagent model tiers (`pro`, `flash`, `flash_lite`, `inherit`). There is no adapter file. Each skill reads as if it were written for Antigravity. This is an independent port, not an official Cursor or Google plugin.

The plugin lives in `plugins/pstack` with a native `plugins/pstack/plugin.json` manifest validated by `agy plugin validate --strict`.

## Install

From GitHub:

```sh
agy plugin install https://github.com/Citrus-Labs-Inc/pstack-gemini/tree/main/plugins/pstack
```

Or from a local clone:

```sh
git clone https://github.com/Citrus-Labs-Inc/pstack-gemini.git
agy plugin install ./pstack-gemini/plugins/pstack
```

Antigravity unpacks the plugin into `~/.gemini/config/plugins/pstack/`. Verify with:

```sh
agy plugin list
agy agents
```

Start a new session, run `/setup-pstack` to choose a model tier per role, then use `/poteto-mode` for work that needs rigor. The setup writes `~/.gemini/config/rules/pstack-models.md` with `trigger: always_on` frontmatter so Antigravity loads it into every new session. The skills are explicit-only (`disable-model-invocation: true`), so they run when you type `/<name>` or when another pstack skill routes to them.

## Additions beyond upstream

- `/automate-maintainer sokra, alex for owner/repo` drafts mode skills from named GitHub users' code, reviews, and design discussions, with a group mode for shared conventions and disagreements.
- `/automate-team owner/repo` discovers a repository's active core contributors first, then builds a team mode.

Both keep evidence and ownership explicit. They create skills without posting or acting as the people studied. Both are shared with [pstack-claude](https://github.com/ScriptedAlchemy/pstack-claude) and [pstack-codex](https://github.com/ScriptedAlchemy/pstack-codex).

## Verify

```sh
./scripts/test.sh
```

It runs the native-port gate (`scripts/check-native.mjs`), `agy plugin validate --strict plugins/pstack` when `agy` is on `PATH`, and the helper-script tests (`statechart` and `poteto-mode/scripts`). The gate fails on any leaked Cursor or Claude Code name, any dangling relative link, any `SKILL.md` over Antigravity's 24 KB body limit, and any skill whose frontmatter `name` differs from its folder.

## Track upstream

`origin` is this port. `upstream` is `https://github.com/cursor/plugins.git`. [UPSTREAM.json](UPSTREAM.json) pins the upstream commit this port was last synced to.

```sh
git remote add upstream https://github.com/cursor/plugins.git # once, if absent
./scripts/check-upstream.sh   # list upstream pstack changes since the pin
./scripts/sync-upstream.sh    # three-way merge them into the port
```

See [UPDATING.md](UPDATING.md) for the procedure and [PORTING.md](PORTING.md) for the Cursor-to-Antigravity mapping every ported file follows.

## License and attribution

MIT, copyright Lauren Tan. See [LICENSE](LICENSE). pstack's skills, playbooks, principles, and personas are Lauren Tan's work. This repository adapts them to Google Antigravity, building on Zack Jackson's `pstack-claude` port.
