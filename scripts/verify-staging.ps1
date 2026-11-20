param(
    [string]$BackendUrl = "http://localhost:8000",
    [string]$FrontendUrl = "http://localhost:8080"
)

$ErrorActionPreference = "Stop"
$health = Invoke-WebRequest -Uri "$BackendUrl/api/ready" -UseBasicParsing
if ($health.StatusCode -ne 200) { throw "Backend readiness check failed: $($health.StatusCode)" }
$frontend = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing
if ($frontend.StatusCode -ne 200) { throw "Frontend readiness check failed: $($frontend.StatusCode)" }
Write-Host "Staging health and frontend readiness checks passed."
