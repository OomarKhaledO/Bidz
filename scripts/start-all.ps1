# Starts every backend service, the API gateway and the frontend, each in its own hidden window.
# Run from the project root:  powershell -ExecutionPolicy Bypass -File scripts/start-all.ps1
# Stop everything with:       scripts/stop-all.ps1
$root = Split-Path -Parent $PSScriptRoot
$services = 'account-service','listing-service','balance-service','notification-service','offers-service','deal-service','chatting-service','adminstration-service','api-gateway'
foreach ($s in $services) {
  Start-Process -WindowStyle Hidden -FilePath cmd.exe -WorkingDirectory "$root\$s" -ArgumentList '/c', "npx nest start > ""%TEMP%\$s.log"" 2>&1"
}
Start-Process -WindowStyle Hidden -FilePath cmd.exe -WorkingDirectory "$root\frontend" -ArgumentList '/c', 'npx next dev -p 3000 > "%TEMP%\frontend.log" 2>&1'
Write-Host 'Starting... open http://localhost:3000 in about 30 seconds. Gateway health: http://localhost:8080/health'
