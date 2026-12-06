# benny

benny gives you two scheduled Antigravity tasks for slack issue reports. one triages each report. the other reproduces confirmed bugs and may prepare a small draft fix.

the files in this directory are dormant setup and automation sources. they do not appear as slash skills.

## set it up

1. point Antigravity at [`FOR_AGENTS.md`](./FOR_AGENTS.md) and name the target repository.
2. let setup merge this whole directory into the target at `.agents/automations/benny/`. it must preserve destination-only files and review conflicts instead of overwriting local edits.
3. make sure pstack is installed where the scheduled runs execute (globally via `agy plugin install https://github.com/Citrus-Labs-Inc/pstack-gemini/tree/main/plugins/pstack`, or registered in the repository's `.agents/plugins.json`).
4. keep user-owned configuration outside the copied pack, for example in `.agents/benny/`. adapt [`configuration.example.yaml`](./templates/configuration.example.yaml) and [`feature-map.example.md`](./skills/reproduce-and-fix-issues/references/feature-map.example.md).
5. commit `.agents/automations/benny/`, any `.agents/agents/` templates, and any secret-free configuration before creating either task.
6. create each scheduled task with `/schedule` (or a GitHub Actions `on: schedule` workflow running headless `agy -p`, as [`SCHEDULING.md`](./SCHEDULING.md) describes). then run the [readiness test](./SCHEDULING.md#readiness-test) on a harmless test report and verify every source-channel post stays in the original thread.

scheduled tasks poll slack instead of receiving slack events, and they run at most once an hour, so a report can wait up to an hour before benny sees it. benny needs a slack MCP connector that reads history and posts thread replies, your tracker, a ledger branch for state, and a verification adapter that runs unattended in the task's environment. installing pstack alone does not activate benny or connect those services.
