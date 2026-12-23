#!/bin/bash
set -e

echo "========================================"
echo "开始执行数据库迁移脚本"
echo "========================================"

# 设置数据库连接参数
DB_HOST=${POSTGRES_HOST:-localhost}
DB_PORT=${POSTGRES_PORT:-5432}
DB_USER=${POSTGRES_USER:-postgres}
DB_PASSWORD=${POSTGRES_PASSWORD:-123456}
DB_NAME=${POSTGRES_DB:-assistant_db}

# 等待PostgreSQL完全启动
echo "等待PostgreSQL启动..."
until PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c '\q'; do
  echo "PostgreSQL还未就绪，等待中..."
  sleep 2
done

echo "PostgreSQL已就绪！"

# 创建数据库（如果不存在）
echo "检查数据库是否存在..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "CREATE DATABASE $DB_NAME;"

echo "数据库 $DB_NAME 已准备就绪"

# 执行迁移脚本
echo "========================================"
echo "开始执行迁移脚本"
echo "========================================"

MIGRATIONS_DIR="/migrations"

# 检查迁移目录是否存在
if [ ! -d "$MIGRATIONS_DIR" ]; then
  echo "错误：迁移目录 $MIGRATIONS_DIR 不存在"
  exit 1
fi

# 按文件名排序执行所有SQL文件
for sql_file in $(ls -1 $MIGRATIONS_DIR/*.sql | sort); do
  if [ -f "$sql_file" ]; then
    echo "执行迁移文件: $(basename $sql_file)"
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$sql_file"
    if [ $? -eq 0 ]; then
      echo "✓ 成功执行: $(basename $sql_file)"
    else
      echo "✗ 执行失败: $(basename $sql_file)"
      exit 1
    fi
  fi
done

echo "========================================"
echo "所有迁移脚本执行完成！"
echo "========================================"

# 验证关键表是否存在
echo "验证关键表..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "\dt"

echo "========================================"
echo "数据库初始化完成！"
echo "========================================"
