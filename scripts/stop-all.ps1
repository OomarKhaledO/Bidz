# Stops only the Bidz processes (services, gateway, frontend), not other Node programs.
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match '-service|api-gateway|frontend' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force; "stopped $($_.ProcessId)" }
