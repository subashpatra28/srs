param(
    [Parameter(Mandatory = $true)]
    [string]$Destination,
    [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $Destination)) {
    New-Item -ItemType Directory -Path $Destination | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupPath = Join-Path $Destination "srs-$timestamp.dump"

if (-not $env:PGHOST -or -not $env:PGDATABASE -or -not $env:PGUSER) {
    throw "Set PGHOST, PGDATABASE, and PGUSER before running pg_dump. Use PGPASSWORD or a password manager for credentials."
}

pg_dump --format=custom --file=$backupPath
Get-ChildItem -LiteralPath $Destination -Filter "srs-*.dump" -File |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
    Remove-Item -Force
Write-Output "Backup created at $backupPath"
Write-Output "Backups older than $RetentionDays days were removed."
