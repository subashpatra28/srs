param(
    [Parameter(Mandatory = $true)]
    [string]$Destination,
    [string]$TaskName = "SRS PostgreSQL Backup",
    [string]$Time = "02:00",
    [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"
$scriptPath = Join-Path $PSScriptRoot "backup-postgres.ps1"
if (-not (Test-Path -LiteralPath $scriptPath -PathType Leaf)) {
    throw "Backup script not found: $scriptPath"
}
if (-not [System.IO.Path]::IsPathRooted($Destination)) {
    throw "Destination must be an absolute path."
}

$action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" -Destination `"$Destination`" -RetentionDays $RetentionDays"
$trigger = New-ScheduledTaskTrigger -Daily -At ([datetime]::ParseExact($Time, "HH:mm", $null))
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Description "SRS PostgreSQL backup with retention" -Force | Out-Null
Write-Output "Registered '$TaskName' to run daily at $Time."
