$ErrorActionPreference = "Continue"
$ports = @(8080, 5173)

foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if ($connections) {
        $processIds = $connections | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($processId in $processIds) {
            try {
                Stop-Process -Id $processId -Force -ErrorAction Stop
                Write-Host "Stopped port $port (PID $processId)" -ForegroundColor Yellow
            } catch {
                Write-Host "Could not stop process on port $port (PID $processId)" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "Port $port is not listening" -ForegroundColor DarkGray
    }
}

Write-Host "Blue Moon local servers stopped." -ForegroundColor Green
