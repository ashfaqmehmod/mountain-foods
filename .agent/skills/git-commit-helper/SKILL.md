---
name: git-commit-helper
description: >-
  Use this skill when staging changes, checking for accidental .env or cache
  files, or generating atomic Conventional Commit messages.
---

# Git Commit Message Helper

Stage clean, atomic changes and generate accurate Conventional Commit messages from the real diff.

## 1. Inspect Working Tree & Check Hygiene

```powershell
git status -s
git diff --stat
```

Before staging anything, verify **none** of these forbidden paths will be committed:
- `.env`, `.env.local`, `.env.*` (except `.env.example` / `.env.template`)
- Credentials, API keys, certificates, or private data dumps
- `.venv/`, `node_modules/`, `__pycache__/`, `.mypy_cache/`, `.ruff_cache/`, `.pytest_cache/`, `dist/`, `.next/`

Avoid blind `git add -A` if sensitive or generated files are untracked — stage explicit paths instead.

## 2. Group Atomic Commits

- Keep unrelated changes in separate commits (e.g., `.agent/` config separate from `feat(api):` or `fix(ui):`).
- Choose the appropriate type and scope:
  - `feat(api):` / `feat(ui):` — new capability
  - `fix(api):` / `fix(ui):` — bug fix
  - `refactor(api):` / `refactor(ui):` — restructuring without behavior change
  - `test(api):` / `test(ui):` — test coverage
  - `chore(db):` / `chore(agent):` — migrations, tooling, `.agent/` config
  - `docs:` — documentation

## 3. Format Output

- **Short:** One-line imperative subject under 72 characters with no trailing period.
- **Detailed** (when multiple files changed): Short subject plus 2–4 concise bullets explaining *what* changed and *why*.
- If the user asks for **"commit message only"**, output only the single-line message in a fenced `text` block.
