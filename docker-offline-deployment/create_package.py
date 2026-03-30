#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
创建智能化平台 Docker 离线部署包
"""

import tarfile
import os
from datetime import datetime

def create_tar_gz(source_dir, output_file):
    """创建 tar.gz 压缩包"""
    print(f"开始打包: {source_dir}")
    print(f"输出文件: {output_file}")
    print("这可能需要几分钟时间，请耐心等待...")
    print()
    
    with tarfile.open(output_file, "w:gz") as tar:
        # 添加整个目录
        tar.add(source_dir, arcname=os.path.basename(source_dir))
    
    print(f"打包完成: {output_file}")
    
    # 显示文件大小
    size = os.path.getsize(output_file)
    size_mb = size / (1024 * 1024)
    size_gb = size / (1024 * 1024 * 1024)
    print(f"文件大小: {size_mb:.2f} MB ({size_gb:.2f} GB)")

if __name__ == "__main__":
    # 项目路径
    deployment_dir = r"E:\智能化平台项目\智能化平台最终版\docker-offline-deployment"
    source_dir = os.path.join(deployment_dir, "offline-deployment-package")
    
    # 生成文件名
    date_str = datetime.now().strftime("%Y%m%d")
    output_file = os.path.join(deployment_dir, f"intelligent-platform-offline-{date_str}.tar.gz")
    
    # 删除旧文件
    if os.path.exists(output_file):
        print(f"删除旧文件: {output_file}")
        os.remove(output_file)
    
    # 创建压缩包
    create_tar_gz(source_dir, output_file)
    
    print()
    print("=" * 50)
    print("打包完成！")
    print("=" * 50)
    print(f"文件位置: {output_file}")
