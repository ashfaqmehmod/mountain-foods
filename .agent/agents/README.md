# Coordinated Agents (`.agent/agents/`)

Universal, project-agnostic subagent definitions. Each agent reads project-specific paths and domain goals from root `AGENTS.md` and follows `.agent/rules/fullstack-architecture.md` and `.agent/rules/code-style-mentorship.md`.

| Agent | Access | Primary Scope | Hands Off To |
| :--- | :--- | :--- | :--- |
| [db-architect.md](./db-architect.md) | Read-only | PostgreSQL schemas, FKs, indexes, soft-delete constraints, Alembic review | `backend-engineer` |
| [backend-engineer.md](./backend-engineer.md) | Read + Write | `backend/` models, schemas, Alembic, CRUD, services, routers, `bruno/` | `frontend-engineer`, `qa-verifier` |
| [frontend-engineer.md](./frontend-engineer.md) | Read + Write | `frontend/` API client, components, pages/routes, hooks, Tailwind UI | `qa-verifier` |
| [qa-verifier.md](./qa-verifier.md) | Read + Write | Docker/DB health, `pytest`, `ruff`, `mypy`, Bruno & frontend verification | `code-reviewer` |
| [code-reviewer.md](./code-reviewer.md) | Read-only | Readability (<35 lines), *why*-comments, security, and architecture audit | Main agent / `git-commit-helper` |

## Standard Handoff Pipeline

```text
db-architect (schema plan)
  └─▶ backend-engineer (models + Alembic + services + routers + bruno/)
        ├─▶ frontend-engineer (UI wired to API contract)
        └─▶ qa-verifier (Docker/DB + pytest + ruff/mypy + build + edge cases)
              └─▶ code-reviewer (audit against rules)
                    └─▶ git-commit-helper (atomic commit)
```

## Model Inheritance Standard

All sub-agent files in this folder intentionally omit any `model:` setting in both YAML frontmatter and body instructions so every sub-agent always inherits the orchestrator's active default model. Keep `model:` omitted when adding new agents.
