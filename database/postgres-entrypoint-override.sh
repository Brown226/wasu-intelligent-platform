#!/bin/bash
set -e

echo "检查并同步数据库密码..."

# 等待数据库启动
until pg_isready -h localhost -U postgres 2>/dev/null; do
    echo "等待数据库启动..."
    sleep 2
done

# 同步 postgres 用户密码
PGPASSWORD="123456" psql -h localhost -U postgres -d postgres -c "ALTER USER postgres WITH PASSWORD '123456';" 2>/dev/null || true

echo "密码同步完成，执行原始命令: docker-entrypoint.sh \$@"
exec docker-entrypoint.sh "$@"
