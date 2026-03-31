# ==============================================
# Docker 部署端口检测脚本
# ==============================================
# 功能：部署前检测端口可用性，发现冲突则终止部署
# 用法：./check-ports.ps1 或双击运行

param(
    [switch]$AutoFix = $false
)

$ErrorActionPreference = "Continue"

# 颜色定义
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    switch ($Color) {
        "Red" { Write-Host $Message -ForegroundColor Red }
        "Green" { Write-Host $Message -ForegroundColor Green }
        "Yellow" { Write-Host $Message -ForegroundColor Yellow }
        "Cyan" { Write-Host $Message -ForegroundColor Cyan }
        default { Write-Host $Message }
    }
}

Write-ColorOutput "==============================================" "Cyan"
Write-ColorOutput "  Docker 部署 - 端口可用性检测" "Cyan"
Write-ColorOutput "==============================================" "Cyan"
Write-Host ""

# 从 .env 读取端口配置
$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    Write-ColorOutput "[错误] .env 配置文件不存在: $envFile" "Red"
    exit 1
}

# 解析 .env 文件
$envContent = Get-Content $envFile -Raw
$portMappings = @{}

# 提取端口配置
$patterns = @(
    @{ Name = "PostgreSQL"; Pattern = "POSTGRES_PORT=(\d+)" },
    @{ Name = "Redis"; Pattern = "REDIS_PORT=(\d+)" },
    @{ Name = "Backend API"; Pattern = "BACKEND_PORT=(\d+)" },
    @{ Name = "Frontend"; Pattern = "FRONTEND_PORT=(\d+)" },
    @{ Name = "MarkItDown"; Pattern = "MARKITDOWN_PORT=(\d+)" },
    @{ Name = "MaxKB"; Pattern = "MAXKB_PORT=(\d+)" }
)

Write-ColorOutput "[1] 读取端口配置..." "Yellow"
foreach ($p in $patterns) {
    if ($envContent -match $p.Pattern) {
        $portMappings[$p.Name] = $matches[1]
        Write-Host "    $($p.Name): $($matches[1])"
    }
}

Write-Host ""
Write-ColorOutput "[2] 检测端口可用性..." "Yellow"

$conflicts = @()
$availablePorts = @()

foreach ($service in $portMappings.Keys) {
    $port = $portMappings[$service]
    $connection = Test-NetConnection -ComputerName "localhost" -Port $port -WarningAction SilentlyContinue

    if ($connection.TcpTestSucceeded) {
        Write-ColorOutput "    [冲突] $service (端口 $port) - 已被占用" "Red"
        $conflicts += @{ Service = $service; Port = $port }
    } else {
        Write-ColorOutput "    [可用] $service (端口 $port)" "Green"
        $availablePorts += $service
    }
}

Write-Host ""

# 检测结果
if ($conflicts.Count -gt 0) {
    Write-ColorOutput "==============================================" "Red"
    Write-ColorOutput "  [失败] 检测到 $(${conflicts}.Count) 个端口冲突" "Red"
    Write-ColorOutput "==============================================" "Red"
    Write-Host ""
    Write-ColorOutput "冲突详情:" "Yellow"
    foreach ($c in $conflicts) {
        Write-Host "    - $($c.Service): 端口 $($c.Port) 已被他用"
    }
    Write-Host ""
    Write-ColorOutput "解决方案:" "Yellow"
    Write-Host "    1. 停止占用端口的服务"
    Write-Host "    2. 或修改 .env 文件中的端口配置"
    Write-Host "    3. 修改后重新运行本脚本"
    Write-Host ""
    Write-ColorOutput "查看占用端口的进程:" "Yellow"
    foreach ($c in $conflicts) {
        Write-Host "    netstat -ano | findstr :$($c.Port)"
    }
    Write-Host ""

    # 自动修复选项
    if ($AutoFix) {
        Write-ColorOutput "[自动修复模式] 正在查找并终止占用端口的进程..." "Yellow"
        foreach ($c in $conflicts) {
            $procInfo = Get-NetTCPConnection -LocalPort $c.Port -ErrorAction SilentlyContinue |
                        Select-Object -ExpandProperty OwningProcess -Unique
            foreach ($pid in $procInfo) {
                $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
                if ($proc) {
                    Write-Host "    尝试终止进程: $($proc.ProcessName) (PID: $pid)..."
                    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
                }
            }
        }
        Write-ColorOutput "[完成] 请重新运行端口检测确认" "Green"
    }

    exit 1
} else {
    Write-ColorOutput "==============================================" "Green"
    Write-ColorOutput "  [成功] 所有端口均可正常使用" "Green"
    Write-ColorOutput "==============================================" "Green"
    Write-Host ""
    Write-ColorOutput "下一步操作:" "Yellow"
    Write-Host "    cd docker"
    Write-Host "    docker-compose up -d"
    Write-Host ""
}

exit 0
