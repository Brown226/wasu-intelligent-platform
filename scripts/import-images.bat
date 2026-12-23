@echo off
REM ==============================================
REM Docker镜像导入脚本 - 用于在离线环境中导入所有镜像
REM 用途: 从tar文件导入Docker镜像到本地Docker环境
REM 使用方法: 在离线环境中运行此脚本
REM 前提条件: 将docker-images-offline目录复制到此脚本所在目录
REM ==============================================

setlocal enabledelayedexpansion

echo ========================================
echo Docker镜像导入工具
echo ========================================
echo.

REM 检查Docker是否运行
docker version >nul 2>&1
if errorlevel 1 (
    echo [错误] Docker未运行或未安装，请先启动Docker
    pause
    exit /b 1
)

REM 设置镜像目录
set IMAGE_DIR=docker-images-offline
if not exist "%IMAGE_DIR%" (
    echo [错误] 找不到镜像目录: %IMAGE_DIR%
    echo 请先运行export-images.bat导出镜像
    pause
    exit /b 1
)

echo [1/3] 导入基础Docker镜像...
echo.

REM 遍历镜像目录中的所有tar文件
for %%F in ("%IMAGE_DIR%\*.tar") do (
    set FILENAME=%%~nF
    echo 正在导入: %%F
    
    docker load -i "%%F"
    if errorlevel 1 (
        echo [错误] 导入失败: %%F
    ) else (
        echo [成功] 已导入: %%F
    )
    echo.
)

echo [2/3] 验证镜像...
echo.

REM 验证关键镜像是否存在
set REQUIRED_IMAGES=postgres:15-alpine node:20-alpine nginx:1.25-alpine redis:7-alpine assistant-backend:latest assistant-frontend:latest

for %%I in (%REQUIRED_IMAGES%) do (
    docker images %%I --format "Found: {{.Repository}}:{{.Tag}}" | findstr /C:"Found:" >nul
    if errorlevel 1 (
        echo [警告] 镜像不存在: %%I
    ) else (
        echo [成功] 镜像已就绪: %%I
    )
)

echo.
echo [3/3] 显示已导入的镜像列表...
echo.
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"

echo ========================================
echo 导入完成!
echo ========================================
echo.
echo 下一步:
echo 1. 根据需要修改 .env 文件配置
echo 2. 运行 docker-compose up -d 启动服务
echo.
pause