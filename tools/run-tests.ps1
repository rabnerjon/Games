# run-tests.ps1 — runs cougar-quest/tests.html in headless Google Chrome and prints the results.
# Exits 0 only when every test passed. Usage: powershell -NoProfile -File tools/run-tests.ps1
# Optional: -Page <path from the repo root> runs a different test page, e.g.
#   powershell -NoProfile -File tools/run-tests.ps1 -Page "ashes-of-hollowmere\expansion_test\tests.html"
param([string]$Page = 'cougar-quest\tests.html')
$ErrorActionPreference = 'Continue'
$repo = Split-Path -Parent $PSScriptRoot
$page = Join-Path $repo $Page
$url = 'file:///' + ($page -replace '\\', '/' -replace ' ', '%20')
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$profileDir = Join-Path $env:TEMP ('cq-test-profile-' + [guid]::NewGuid())

# --virtual-time-budget lets timers (like the 10-second scripture timer) finish instantly.
$dom = & $chrome --headless=new --disable-gpu --no-first-run "--user-data-dir=$profileDir" `
  --virtual-time-budget=60000 --dump-dom $url 2>$null | Out-String
Remove-Item -Recurse -Force $profileDir -ErrorAction SilentlyContinue

[regex]::Matches($dom, '(PASS|FAIL|LOAD ERROR)  [^<]*') | ForEach-Object { [System.Net.WebUtility]::HtmlDecode($_.Value) }
$summary = [regex]::Match($dom, '\d+ passed, \d+ failed').Value
if (-not $summary) { $summary = 'no summary (page did not finish)' }
$summary
if ($summary -match '^\d+ passed, 0 failed$' -and $dom -notmatch 'LOAD ERROR') { exit 0 } else { exit 1 }
