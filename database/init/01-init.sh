#!/bin/bash

# ==============================================
# 数据库初始化脚本
# ==============================================
# 此脚本在Docker容器启动时自动执行

set -e

echo "========================================="
echo "  数据库初始化脚本"
echo "========================================="
echo ""

# 数据库连接配置
DB_HOST=${POSTGRES_HOST:-postgres}
DB_PORT=${POSTGRES_PORT:-5432}
DB_USER=${POSTGRES_USER:-postgres}
DB_PASSWORD=${POSTGRES_PASSWORD:-123456}
DB_NAME=${POSTGRES_DB:-assistant_db}

# 等待数据库就绪
echo "等待数据库启动..."
until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" 2>/dev/null; do
    echo "数据库尚未就绪，等待5秒..."
    sleep 5
done
echo "数据库已就绪！"
echo ""

# 迁移文件目录
MIGRATIONS_DIR="/migrations"

if [ -d "$MIGRATIONS_DIR" ]; then
    echo "发现迁移文件目录: $MIGRATIONS_DIR"
    echo "开始执行数据库迁移..."
    echo ""

    # 按文件名顺序执行所有SQL文件
    for migration_file in "$MIGRATIONS_DIR"/*.sql; do
        if [ -f "$migration_file" ]; then
            filename=$(basename "$migration_file")
            echo "执行迁移: $filename"

            # 设置环境变量以便psql使用
            export PGPASSWORD="$DB_PASSWORD"

            # 执行SQL文件
            psql -h "$DB_HOST" \
                 -p "$DB_PORT" \
                 -U "$DB_USER" \
                 -d "$DB_NAME" \
                 -f "$migration_file"

            if [ $? -eq 0 ]; then
                echo "✓ $filename 执行成功"
            else
                echo "✗ $filename 执行失败"
                exit 1
            fi
            echo ""
        fi
    done

    echo "========================================="
    echo "  数据库迁移完成！"
    echo "========================================="
else
    echo "未找到迁移文件目录，跳过数据库迁移"
fi
