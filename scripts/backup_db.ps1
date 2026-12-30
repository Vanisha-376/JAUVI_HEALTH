# JAUVI HEALTH — Local SQLite Backup Utility
$root = Split-Path -Parent $PSScriptRoot
$db = Join-Path $root "backend\jauvi_health.db"
$backupDir = Join-Path $root "backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

if (Test-Path $db) {
    $stamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $dest = Join-Path $backupDir "jauvi_health_$stamp.db"
    Copy-Item -Path $db -Destination $dest -Force
    Write-Host "Backup saved to: $dest" -ForegroundColor Green
} else {
    Write-Host "No SQLite database found at $db yet." -ForegroundColor Yellow
}
