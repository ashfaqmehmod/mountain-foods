# Universal `.agent/` Workspace System

This `.agent/` directory is a **project-agnostic, plug-and-play** engineering system for full-stack applications (**Python + FastAPI + SQLModel + Alembic + PostgreSQL + Docker**, **Next.js / React + TypeScript / JS + Tailwind CSS**, and **Bruno**).

All project-specific details (project name, domain entities, package paths, ports, and active goals) live **only** in the root `AGENTS.md` file.

## Directory Structure

```text
<project-root>/
├── AGENTS.md                              # ONLY project-specific config file
└── .agent/
    ├── README.md                          # This universal guide
    ├── hooks.json                         # Lifecycle hook registry (SessionStart, PreToolUse)
    ├── rules/
    │   ├── code-style-mentorship.md       # Readability (<35 lines), WHY comments, secrets, 3-bullet recap
    │   └── fullstack-architecture.md      # Universal backend, frontend, Bruno, and git standards
    ├── skills/
    │   ├── add-domain-entity/SKILL.md     # End-to-end entity runbook (DB -> API -> Bruno -> UI)
    │   ├── verify-project/SKILL.md        # Docker/DB, lint/types/tests, Bruno, and build checks
    │   └── git-commit-helper/SKILL.md     # Hygiene check + atomic Conventional Commit helper
    ├── agents/
    │   ├── README.md                      # Agent roles, boundaries, and handoff pipeline
    │   ├── db-architect.md                # Read-only PostgreSQL schema & migration advisor
    │   ├── backend-engineer.md            # FastAPI + SQLModel + Alembic + Bruno engineer
    │   ├── frontend-engineer.md           # Next.js / React + Tailwind UI engineer
    │   ├── qa-verifier.md                 # Pytest, lint/type, Bruno, and build verifier
    │   └── code-reviewer.md               # Read-only quality, security, and rule auditor
    └── hooks/
        ├── README.md                      # Hook reference and manual test commands
        ├── session-context.ps1            # Auto-loads root AGENTS.md on SessionStart
        └── safety-guard.ps1               # Blocks destructive SQL/Git and .env exposure
```

## How the Pieces Work Together

1. **Root `AGENTS.md` + `SessionStart` Hook:** When a session starts, `session-context.ps1` reads `AGENTS.md` and sets the project context alongside the universal rules.
2. **Rules (`rules/`):** Always-on coding standards (`code-style-mentorship.md` and `fullstack-architecture.md`).
3. **Coordinated Agents (`agents/`):** Specialized workers hand off cleanly from schema design (`db-architect`) → backend (`backend-engineer`) → frontend (`frontend-engineer`) → verification (`qa-verifier`) → final audit (`code-reviewer`).
4. **Skills (`skills/`):** Step-by-step runbooks loaded on demand for adding entities (`add-domain-entity`), running full verification (`verify-project`), and committing (`git-commit-helper`).
5. **Safety Hook (`hooks/safety-guard.ps1`):** Gates `run_command` to prevent `DROP DATABASE`, force-pushes, or `.env` leaks.

## Model Inheritance Standard for Sub-Agents

- **Always omit `model:` in `.agent/agents/*.md`:** Do not set a `model:` field in sub-agent YAML frontmatter or body instructions. Every sub-agent must omit `model:` so it automatically inherits the orchestrator's active default model, keeping `.agent/` portable across IDE/CLI model configurations.
- Any new sub-agent added under `.agent/agents/` must follow this same convention (`name`, `description`, `write_tools` only in frontmatter).

## Plug-and-Play: Reusing `.agent/` in Any New Project

1. Copy the entire `.agent/` folder into your new project root.
2. Copy `AGENTS.md` to the new project root and edit its **Project Identity**, **Paths & Commands**, **Core Entities**, and **Active Goals** sections.
3. Validate `hooks.json` and both `.ps1` scripts on Windows PowerShell:
   ```powershell
   Get-Content .\.agent\hooks.json -Raw | ConvertFrom-Json | Out-Null
   '{"cwd":"."}' | powershell -NoProfile -ExecutionPolicy Bypass -File .\.agent\hooks\session-context.ps1
   ```
