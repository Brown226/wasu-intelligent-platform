#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MarkItDown 文件转换桥接脚本
用于 Node.js 后端调用 MarkItDown 库进行文件转换
"""

import sys
import json
import logging
import traceback
import io
from pathlib import Path
from typing import Optional

# 强制设置标准输出为 UTF-8 编码（Windows 兼容）
if sys.platform == 'win32':
    import os
    # 设置环境变量
    os.environ['PYTHONIOENCODING'] = 'utf-8'
    # 重新配置标准输出
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stderr)]
)
logger = logging.getLogger(__name__)


def convert_file(
    input_path: str,
    output_format: str = 'markdown',
    extension: Optional[str] = None,
    mime_type: Optional[str] = None,
    use_docintel: bool = False,
    endpoint: Optional[str] = None,
    use_plugins: bool = False,
    keep_data_uris: bool = False
) -> dict:
    """
    转换文件为 Markdown 格式
    
    Args:
        input_path: 输入文件路径
        output_format: 输出格式（目前只支持 markdown）
        extension: 文件扩展名提示
        mime_type: MIME 类型提示
        use_docintel: 是否使用 Document Intelligence
        endpoint: Document Intelligence 端点
        use_plugins: 是否使用插件
        keep_data_uris: 是否保留数据 URI
        
    Returns:
        包含 markdown、title、metadata 的字典
    """
    try:
        from markitdown import MarkItDown
        
        # 验证文件是否存在
        if not Path(input_path).exists():
            raise FileNotFoundError(f"文件不存在：{input_path}")
        
        # 初始化 MarkItDown
        md = MarkItDown(enable_builtins=True)
        
        # 转换文件
        result = md.convert(
            input_path,
            extension=extension,
            mime_type=mime_type,
            use_docintel=use_docintel,
            endpoint=endpoint,
            use_plugins=use_plugins,
            keep_data_uris=keep_data_uris
        )
        
        # 提取结果
        markdown_content = result.markdown if hasattr(result, 'markdown') else str(result)
        title = result.title if hasattr(result, 'title') else Path(input_path).stem
        metadata = result.metadata if hasattr(result, 'metadata') else {}
        
        return {
            'success': True,
            'markdown': markdown_content,
            'title': title,
            'metadata': metadata,
            'file_path': input_path,
            'file_size': Path(input_path).stat().st_size
        }
        
    except Exception as e:
        logger.error(f"转换失败：{str(e)}")
        logger.error(traceback.format_exc())
        return {
            'success': False,
            'error': str(e),
            'error_type': type(e).__name__,
            'file_path': input_path
        }


def convert_stream(stream_data: bytes, extension: str = None) -> dict:
    """
    从字节流转换文件为 Markdown 格式
    
    Args:
        stream_data: 文件字节数据
        extension: 文件扩展名提示
        
    Returns:
        包含 markdown、title、metadata 的字典
    """
    try:
        from markitdown import MarkItDown
        import tempfile
        
        # 创建临时文件
        with tempfile.NamedTemporaryFile(delete=False, suffix=f'.{extension}' if extension else '') as tmp:
            tmp.write(stream_data)
            tmp_path = tmp.name
        
        try:
            # 转换临时文件
            result = convert_file(tmp_path, extension=extension)
            return result
        finally:
            # 清理临时文件
            try:
                Path(tmp_path).unlink()
            except Exception as e:
                logger.warning(f"清理临时文件失败：{e}")
                
    except Exception as e:
        logger.error(f"流转换失败：{str(e)}")
        logger.error(traceback.format_exc())
        return {
            'success': False,
            'error': str(e),
            'error_type': type(e).__name__
        }


def main():
    """主函数：处理命令行参数"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='MarkItDown 文件转换桥接工具',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  # 转换文件
  python markitdown_wrapper.py input.pdf
  
  # 转换文件并指定扩展名
  python markitdown_wrapper.py input --extension pdf
  
  # 从 stdin 读取
  cat input.pdf | python markitdown_wrapper.py --stdin
  
  # 输出到文件
  python markitdown_wrapper.py input.pdf -o output.json
        """
    )
    
    parser.add_argument('input', nargs='?', help='输入文件路径')
    parser.add_argument('--stdin', action='store_true', help='从 stdin 读取文件')
    parser.add_argument('--extension', '-x', help='文件扩展名提示')
    parser.add_argument('--mime-type', '-m', help='MIME 类型提示')
    parser.add_argument('--output', '-o', help='输出文件路径（JSON 格式）')
    parser.add_argument('--use-plugins', action='store_true', help='使用插件')
    parser.add_argument('--keep-data-uris', action='store_true', help='保留数据 URI')
    parser.add_argument('--verbose', '-v', action='store_true', help='详细输出')
    
    args = parser.parse_args()
    
    if args.verbose:
        logging.getLogger().setLevel(logging.DEBUG)
    
    # 处理输入
    if args.stdin:
        # 从 stdin 读取
        if not args.extension:
            logger.error("从 stdin 读取时必须指定 --extension")
            sys.exit(1)
        
        stream_data = sys.stdin.buffer.read()
        result = convert_stream(stream_data, extension=args.extension)
    elif args.input:
        # 从文件读取
        result = convert_file(
            args.input,
            extension=args.extension,
            mime_type=args.mime_type,
            use_plugins=args.use_plugins,
            keep_data_uris=args.keep_data_uris
        )
    else:
        logger.error("必须指定输入文件或使用 --stdin")
        parser.print_help()
        sys.exit(1)
    
    # 输出结果
    output_json = json.dumps(result, ensure_ascii=False, indent=2)
    
    if args.output:
        # 输出到文件
        Path(args.output).write_text(output_json, encoding='utf-8')
        logger.info(f"结果已写入：{args.output}")
    else:
        # 输出到 stdout - 使用 sys.stdout.write 确保编码正确
        sys.stdout.write(output_json)
        sys.stdout.write('\n')
        sys.stdout.flush()
    
    # 根据成功与否设置退出码
    sys.exit(0 if result.get('success') else 1)


if __name__ == '__main__':
    main()
