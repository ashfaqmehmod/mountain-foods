# Project-agnostic SessionStart hook (Windows PowerShell)
# Reads the hook JSON payload from stdin, loads root AGENTS.md automatically,
# and injects universal .agent/ workflow reminders for the session.

$rawInput = [Console]::In.ReadToEnd()
$payload = $null

if (-not [string]::IsNullOrWhiteSpace($rawInput)) {
    try {
        $payload = $rawInput | ConvertFrom-Json
    } catch {
        $payload = $null
    }
}

$workspaceRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if ($payload -and $payload.cwd -and (Test-Path (Join-Path $payload.cwd "AGENTS.md"))) {
    $workspaceRoot = $payload.cwd
}

$agentsPath = Join-Path $workspaceRoot "AGENTS.md"
$projectSummary = "No root AGENTS.md found in workspace."

if (Test-Path $agentsPath) {
    $agentsText = [System.IO.File]::ReadAllText($agentsPath).Trim()
    if ($agentsText.Length -gt 1000) {
        $agentsText = $agentsText.Substring(0, 1000) + "..."
    }
    $projectSummary = "Loaded project config from AGENTS.md:`n$agentsText"
}

$reminder = @"
$projectSummary

Universal .agent/ workflow active:
- Follow .agent/rules/code-style-mentorship.md (<35-line functions, WHY comments, no hardcoded secrets/PII, and end non-trivial code changes with the 3-bullet 'How to Explain This' summary).
- Follow .agent/rules/fullstack-architecture.md (routers/ -> services/ -> crud.py -> models.py & schemas.py, pydantic-settings, soft deletes, Alembic, Bruno).
- Use .agent/skills/ (add-domain-entity, verify-project, git-commit-helper) and .agent/agents/ handoffs.
"@

$response = @{
    injectSteps = @(
        @{
            systemMessage = @{
                systemMessage = $reminder
            }
        }
    )
}

$response | ConvertTo-Json -Depth 5 -Compress
