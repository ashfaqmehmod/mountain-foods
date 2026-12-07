# Project-agnostic PreToolUse hook for run_command (Windows PowerShell)
# Blocks destructive SQL/Git commands and accidental .env exposure while
# allowing safe template files such as .env.example.

$rawInput = [Console]::In.ReadToEnd()
if ([string]::IsNullOrWhiteSpace($rawInput)) {
    '{"decision":"allow"}'
    exit 0
}

try {
    $payload = $rawInput | ConvertFrom-Json
    $commandLine = [string]$payload.toolCall.args.CommandLine
} catch {
    '{"decision":"ask","reason":"Could not parse command payload for safety check."}'
    exit 0
}

if ([string]::IsNullOrWhiteSpace($commandLine)) {
    '{"decision":"allow"}'
    exit 0
}

$blockedRules = @(
    @{
        Pattern = '(?i)\bDROP\s+(DATABASE|TABLE|SCHEMA)\b'
        Reason  = 'Destructive SQL DROP statement blocked.'
    },
    @{
        Pattern = '(?i)\bTRUNCATE\s+TABLE\b'
        Reason  = 'Destructive SQL TRUNCATE TABLE statement blocked.'
    },
    @{
        Pattern = '(?i)\bgit\s+reset\s+--hard\b'
        Reason  = 'Destructive git reset --hard blocked.'
    },
    @{
        Pattern = '(?i)\bgit\s+clean\s+-[a-zA-Z]*f'
        Reason  = 'Destructive git clean -f blocked.'
    },
    @{
        Pattern = '(?i)\bgit\s+push\b[^\r\n;|&]*(\s--force\b|\s-f\b)'
        Reason  = 'Force-pushing (git push --force / -f) is blocked.'
    },
    @{
        Pattern = '(?i)\brm\s+-[a-zA-Z]*rf\s+(/|\.\.)'
        Reason  = 'Destructive recursive delete on root or parent path blocked.'
    },
    @{
        Pattern = '(?i)\bgit\s+add\b[^\r\n;|&]*\.env(?!(?:\.example|\.sample|\.template)\b)(?:\.[a-z0-9_-]+)?(?:\s|$|["''])'
        Reason  = 'Staging .env secret files with git add is blocked (use .env.example).'
    },
    @{
        Pattern = '(?i)\b(cat|type|get-content|gc|more|less|head|tail|printenv)\b[^\r\n;|&]*\.env(?!(?:\.example|\.sample|\.template)\b)(?:\.[a-z0-9_-]+)?(?:\s|$|["''])'
        Reason  = 'Printing .env secrets to terminal output is blocked (reading .env.example is allowed).'
    }
)

foreach ($rule in $blockedRules) {
    if ($commandLine -match $rule.Pattern) {
        $result = @{
            decision = "deny"
            reason   = "Blocked by .agent/hooks/safety-guard.ps1: $($rule.Reason)"
        }
        $result | ConvertTo-Json -Compress
        exit 0
    }
}

'{"decision":"ask"}'
