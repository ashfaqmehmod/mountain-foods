# Lifecycle Hooks (`.agent/hooks/`)

Antigravity loads lifecycle hooks from [hooks.json](../hooks.json). Hook commands execute on Windows PowerShell with `.agent/` as their working directory and exchange JSON over `stdin` and `stdout`.

## Enabled Hooks

1. **`session-context` (`SessionStart`)**
   - Script: [session-context.ps1](./session-context.ps1)
   - Reads the active project's root `AGENTS.md` automatically and injects universal reminders for `.agent/rules/`, `.agent/skills/`, and `.agent/agents/`.

2. **`safety-guard` (`PreToolUse` on `run_command`)**
   - Script: [safety-guard.ps1](./safety-guard.ps1)
   - Blocks destructive SQL (`DROP DATABASE`, `DROP TABLE`, `DROP SCHEMA`, `TRUNCATE TABLE`), destructive Git (`git reset --hard`, `git clean -f`, `git push --force` / `-f`), root/parent recursive wipes, and staging or printing `.env` secret files (while allowing `.env.example`, `.env.sample`, and `.env.template`).
   - To disable temporarily, set `"enabled": false` under `"safety-guard"` in [hooks.json](../hooks.json).

## Manual Verification (PowerShell)

```powershell
'{"cwd":"."}' | powershell -NoProfile -ExecutionPolicy Bypass -File .\.agent\hooks\session-context.ps1
'{"toolCall":{"name":"run_command","args":{"CommandLine":"git push --force"}}}' | powershell -NoProfile -ExecutionPolicy Bypass -File .\.agent\hooks\safety-guard.ps1
```
