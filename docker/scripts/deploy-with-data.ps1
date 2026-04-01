# ==============================================
# Production Deployment Script (Preserve Data)
# ==============================================
# Usage: ./deploy-with-data.ps1
# Usage: ./deploy-with-data.ps1 -ImagePath "/path/to/images"

param(
    [string]$ImagePath = ""
)

$ErrorActionPreference = "Continue"

$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$PROJECT_DIR = Split-Path -Parent $SCRIPT_DIR
$BACKUP_DIR = Join-Path $SCRIPT_DIR "data\postgres-backup"
$IMAGES_DIR = if ($ImagePath) { $ImagePath } else { $PROJECT_DIR }

Write-Host ""
Write-Host "=============================================="
Write-Host "  Production Deployment Script"
Write-Host "=============================================="
Write-Host ""

if ($ImagePath) {
    Write-Host "Using image directory: $IMAGES_DIR"
} else {
    Write-Host "Using local images"
}
Write-Host ""

# 1. Check service status
Write-Host "[1] Checking service status..."
$runningServices = docker ps | Select-String "assistant_db"
if ($runningServices) {
    Write-Host "Found running services"
    $runningFlag = $true
} else {
    Write-Host "No running services found"
    $runningFlag = $false
}

# Check for local backup file
$localBackup = Join-Path $BACKUP_DIR "assistant_db_backup_latest.dump"
if (Test-Path $localBackup) {
    Write-Host "Found local backup: $localBackup"
    $useLocalBackup = $true
} else {
    Write-Host "No local backup found: $localBackup"
    $useLocalBackup = $false
}
Write-Host ""

# 2. Backup production data
Write-Host "[2] Backing up production data..."
if ($runningFlag) {
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $backupFile = "production_backup_$timestamp.dump"

    Write-Host "Backing up database..."
    docker exec assistant_db pg_dump -U postgres -d assistant_db -Fc -b -v -f /tmp/$backupFile
    docker cp assistant_db:/tmp/$backupFile "$BACKUP_DIR\$backupFile"

    Write-Host "Backup saved: $BACKUP_DIR\$backupFile"
} else {
    Write-Host "[SKIP] No running services"
}
Write-Host ""

# 3. Import new images
Write-Host "[3] Importing images..."
if ($ImagePath) {
    $backendTar = Join-Path $ImagePath "assistant-backend.tar"
    $frontendTar = Join-Path $ImagePath "assistant-frontend.tar"

    if (Test-Path $backendTar) {
        Write-Host "Loading backend image..."
        docker load -i $backendTar
    }

    if (Test-Path $frontendTar) {
        Write-Host "Loading frontend image..."
        docker load -i $frontendTar
    }
} else {
    Write-Host "[SKIP] Using existing images"
}

# Verify images
Write-Host "Verifying images..."
$backendOk = docker images | Select-String "assistant-backend"
$frontendOk = docker images | Select-String "assistant-frontend"

if (-not ($backendOk -and $frontendOk)) {
    Write-Host "[ERROR] Image verification failed"
    Write-Host "  Backend: $(if ($backendOk) { 'OK' } else { 'MISSING' })"
    Write-Host "  Frontend: $(if ($frontendOk) { 'OK' } else { 'MISSING' })"
    exit 1
}
Write-Host "[OK] Images verified"
Write-Host ""

# 4. Rebuild services
Write-Host "[4] Rebuilding services..."

Push-Location $SCRIPT_DIR

Write-Host "Stopping services..."
docker compose down

Write-Host "Starting services..."
docker compose up -d

Pop-Location

# Wait for database
Write-Host "Waiting for database..."
for ($i = 1; $i -le 30; $i++) {
    $pgReady = docker exec assistant_db pg_isready -U postgres 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Database is ready"
        break
    }
    Start-Sleep -Seconds 1
}
Write-Host ""

# 5. Restore data
Write-Host "[5] Restoring production data..."

# Prefer local backup, then latest production_backup
if ($useLocalBackup) {
    $restoreSource = $localBackup
} else {
    $latestBackup = Get-ChildItem -Path $BACKUP_DIR -Filter "production_backup_*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($latestBackup) {
        $restoreSource = $latestBackup.FullName
    }
}

if ($restoreSource) {
    Write-Host "Using backup: $restoreSource"
    docker cp $restoreSource assistant_db:/tmp/restore_backup.dump
    docker exec -i assistant_db pg_restore -U postgres -d assistant_db -c --if-exists /tmp/restore_backup.dump
    Write-Host "[OK] Data restored"
} else {
    Write-Host "[SKIP] No backup found"
}
Write-Host ""

# 6. Verify
Write-Host "[6] Verifying deployment..."
Start-Sleep -Seconds 5

Write-Host "Container status:"
docker compose ps

Write-Host ""
Write-Host "Backend health:"
try {
    $health = Invoke-WebRequest -Uri http://localhost:3005/api/health -UseBasicParsing -TimeoutSec 5 -ErrorAction SilentlyContinue
    if ($health) {
        Write-Host $health.Content
    }
} catch {
    Write-Host "[WARN] Health check failed"
}

Write-Host ""
Write-Host "Database check:"
$userCount = docker exec assistant_db psql -U postgres -d assistant_db -t -c "SELECT COUNT(*) FROM users;" 2>$null
$userCount = $userCount.Trim()
Write-Host "Users count: $userCount"
Write-Host ""

# 7. Complete
Write-Host "=============================================="
Write-Host "  Deployment Complete!"
Write-Host "=============================================="
Write-Host ""
Write-Host "Access URLs:"
Write-Host "  Frontend: http://localhost:8081"
Write-Host "  Backend:  http://localhost:3005"
Write-Host ""
Write-Host "Backup location:"
Write-Host "  $BACKUP_DIR"
Write-Host ""
