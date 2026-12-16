param(
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# Load local .env if present (without overriding already-set environment variables)
$envFile = Join-Path $root ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#")) { return }
        $idx = $line.IndexOf("=")
        if ($idx -gt 0) {
            $k = $line.Substring(0, $idx).Trim()
            $v = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
            if ($k -and -not [Environment]::GetEnvironmentVariable($k, "Process")) {
                [Environment]::SetEnvironmentVariable($k, $v, "Process")
            }
        }
    }
}

if (-not $env:JAVA_HOME) {
    $java = (Get-Command java -ErrorAction SilentlyContinue)
    if (-not $java) {
        throw "Java not found in PATH. Please install JDK 21+ or set JAVA_HOME."
    }
    $env:JAVA_HOME = Split-Path (Split-Path $java.Source)
}
$env:MAVEN_OPTS = "-Djava.net.preferIPv4Stack=true -Dmaven.wagon.http.retryHandler.count=5 -Dmaven.wagon.rto=120000"

$backendLog = Join-Path $root "backend\backend.log"
$backendErr = Join-Path $root "backend\backend.err.log"
$frontendLog = Join-Path $root "frontend\vite.log"
$frontendErr = Join-Path $root "frontend\vite.err.log"

Write-Host "Blue Moon - starting local development environment" -ForegroundColor Cyan
Write-Host "JAVA_HOME: $env:JAVA_HOME"

if (-not (Test-Path (Join-Path $root "frontend\node_modules"))) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    & npm install --prefix (Join-Path $root "frontend") --no-audit --no-fund
}

$backend = Start-Process -FilePath (Join-Path $root "backend\mvnw.cmd") `
    -ArgumentList "spring-boot:run" `
    -WorkingDirectory (Join-Path $root "backend") `
    -RedirectStandardOutput $backendLog `
    -RedirectStandardError $backendErr `
    -PassThru -WindowStyle Hidden

$frontend = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory (Join-Path $root "frontend") `
    -RedirectStandardOutput $frontendLog `
    -RedirectStandardError $frontendErr `
    -PassThru -WindowStyle Hidden

Write-Host "Backend PID: $($backend.Id)  |  Frontend PID: $($frontend.Id)"
Write-Host "Waiting for backend..." -ForegroundColor Yellow

$ready = $false
for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Seconds 2
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8080/v3/api-docs" -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {
        # Backend not ready yet
    }
}

if ($ready) {
    Write-Host "Backend ready at http://localhost:8080" -ForegroundColor Green
} else {
    Write-Host "Backend is not responding. See log: $backendLog" -ForegroundColor Red
}

Write-Host "Frontend: http://127.0.0.1:5173" -ForegroundColor Green
Write-Host "Swagger:  http://localhost:8080/swagger-ui.html" -ForegroundColor Green
Write-Host "Demo accounts: admin (ADMIN) | ketoan (ACCOUNTANT) | resident (RESIDENT)  -  password 123456" -ForegroundColor Cyan

if (-not $NoBrowser) {
    Start-Process "http://127.0.0.1:5173"
}
