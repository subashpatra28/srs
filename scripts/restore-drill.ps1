param(
    [Parameter(Mandatory = $true)]
    [string]$BackupPath,
    [Parameter(Mandatory = $true)]
    [string]$RestoreDatabase
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $BackupPath -PathType Leaf)) {
    throw "Backup file does not exist: $BackupPath"
}
if (-not $env:PGHOST -or -not $env:PGUSER) {
    throw "Set PGHOST and PGUSER before running a restore drill. Use a disposable database."
}
if ($RestoreDatabase -in @("postgres", "template0", "template1")) {
    throw "RestoreDatabase must be a disposable application database, not a PostgreSQL template database."
}

pg_restore --clean --if-exists --exit-on-error --dbname=$RestoreDatabase $BackupPath
Write-Output "Restore drill completed successfully for database $RestoreDatabase."
