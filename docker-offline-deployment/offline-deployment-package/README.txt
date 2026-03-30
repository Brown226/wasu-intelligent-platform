智能化平台 Docker 离线部署包
================================

目录结构：
- docker-compose.yml      Docker Compose 配置文件
- .env.example           环境变量配置示例
- scripts/               部署脚本目录
  - install.sh          安装脚本
  - start.sh            启动脚本
  - stop.sh             停止脚本
  - backup.sh           备份脚本
- init-scripts/          数据库初始化脚本
  - 01-init-admin.sql   默认管理员账号初始化
- offline-images/        Docker 镜像文件
  - intelligent-platform-images.tar
  - images-list.txt

默认管理员账号：
- 用户名: admin
- 密码: admin123
- 邮箱: admin@company.com
- 说明: 首次启动时自动创建，请及时修改密码

部署步骤：
1. 复制 .env.example 为 .env 并修改配置
2. 运行 ./scripts/install.sh 安装
3. 运行 ./scripts/start.sh 启动服务
4. 使用 admin / admin123 登录系统

详细说明请参考：DOCKER-OFFLINE-DEPLOYMENT-GUIDE.md
