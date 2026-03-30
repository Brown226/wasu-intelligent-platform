#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
反向转换脚本：Markdown 转 Word/Excel/PPT/PDF/HTML
"""

import sys
import json
import logging
import io
import argparse
from pathlib import Path

# 强制设置标准输出为 UTF-8 编码（Windows 兼容）
if sys.platform == 'win32':
    import os
    os.environ['PYTHONIOENCODING'] = 'utf-8'
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stderr)]
)
logger = logging.getLogger(__name__)


def markdown_to_docx(markdown_content: str, output_path: str) -> bool:
    """Markdown 转 Word"""
    try:
        from docx import Document
        from docx.shared import Pt, Inches, RGBColor
        from docx.enum.text import WD_ALIGN_PARAGRAPH
        import re

        doc = Document()
        
        # 简单的 Markdown 解析
        lines = markdown_content.split('\n')
        i = 0
        while i < len(lines):
            line = lines[i].strip()
            
            # 标题
            if line.startswith('# '):
                p = doc.add_heading(line[2:], level=1)
            elif line.startswith('## '):
                p = doc.add_heading(line[3:], level=2)
            elif line.startswith('### '):
                p = doc.add_heading(line[4:], level=3)
            elif line.startswith('#### '):
                p = doc.add_heading(line[5:], level=4)
            # 列表
            elif line.startswith('- ') or line.startswith('* '):
                doc.add_paragraph(line[2:], style='List Bullet')
            elif re.match(r'^\d+\.\s', line):
                text = re.sub(r'^\d+\.\s', '', line)
                doc.add_paragraph(text, style='List Number')
            # 代码块
            elif line.startswith('```'):
                code_lines = []
                i += 1
                while i < len(lines) and not lines[i].startswith('```'):
                    code_lines.append(lines[i])
                    i += 1
                if code_lines:
                    p = doc.add_paragraph()
                    run = p.add_run('\n'.join(code_lines))
                    run.font.name = 'Courier New'
                    run.font.size = Pt(10)
            # 普通段落
            elif line:
                # 处理粗体和斜体
                p = doc.add_paragraph()
                parts = re.split(r'(\*\*.*?\*\*|\*.*?\*|__.*?__|_.*?_)', line)
                for part in parts:
                    if part.startswith('**') and part.endswith('**'):
                        run = p.add_run(part[2:-2])
                        run.bold = True
                    elif part.startswith('*') and part.endswith('*'):
                        run = p.add_run(part[1:-1])
                        run.italic = True
                    elif part.startswith('__') and part.endswith('__'):
                        run = p.add_run(part[2:-2])
                        run.bold = True
                    elif part.startswith('_') and part.endswith('_'):
                        run = p.add_run(part[1:-1])
                        run.italic = True
                    else:
                        p.add_run(part)
            
            i += 1
        
        doc.save(output_path)
        logger.info(f"Word 文档已生成: {output_path}")
        return True
    except ImportError:
        logger.error("缺少 python-docx 库")
        raise Exception("缺少 python-docx 库，请安装: pip install python-docx")
    except Exception as e:
        logger.error(f"生成 Word 文档失败: {e}")
        raise


def markdown_to_html(markdown_content: str, output_path: str) -> bool:
    """Markdown 转 HTML"""
    try:
        import markdown
        
        # 转换 Markdown 为 HTML
        html_content = markdown.markdown(
            markdown_content,
            extensions=['tables', 'fenced_code', 'toc']
        )
        
        # 添加基本样式
        full_html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Converted Document</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            line-height: 1.6;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            color: #333;
        }}
        h1 {{ color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }}
        h2 {{ color: #34495e; border-bottom: 1px solid #bdc3c7; padding-bottom: 8px; }}
        h3 {{ color: #7f8c8d; }}
        code {{
            background: #f4f4f4;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: Consolas, Monaco, "Courier New", monospace;
        }}
        pre {{
            background: #f4f4f4;
            padding: 16px;
            border-radius: 5px;
            overflow-x: auto;
        }}
        pre code {{
            background: none;
            padding: 0;
        }}
        blockquote {{
            border-left: 4px solid #3498db;
            margin: 0;
            padding-left: 16px;
            color: #666;
        }}
        table {{
            border-collapse: collapse;
            width: 100%;
            margin: 16px 0;
        }}
        th, td {{
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
        }}
        th {{
            background: #f2f2f2;
            font-weight: bold;
        }}
    </style>
</head>
<body>
{html_content}
</body>
</html>"""
        
        Path(output_path).write_text(full_html, encoding='utf-8')
        logger.info(f"HTML 文件已生成: {output_path}")
        return True
    except ImportError:
        logger.error("缺少 markdown 库")
        raise Exception("缺少 markdown 库，请安装: pip install markdown")
    except Exception as e:
        logger.error(f"生成 HTML 文件失败: {e}")
        raise


def markdown_to_xlsx(markdown_content: str, output_path: str) -> bool:
    """Markdown 转 Excel（提取表格）"""
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
        import re
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Sheet1"
        
        # 提取 Markdown 表格
        table_pattern = r'\|(.+?)\|\n\|[-:\s|]+\|\n((?:\|.+\|\n?)+)'
        tables = re.findall(table_pattern, markdown_content)
        
        if tables:
            row_idx = 1
            for header_line, body_lines in tables:
                # 处理表头
                headers = [h.strip() for h in header_line.split('|') if h.strip()]
                for col_idx, header in enumerate(headers, 1):
                    cell = ws.cell(row=row_idx, column=col_idx, value=header)
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                row_idx += 1
                
                # 处理表格内容
                for line in body_lines.strip().split('\n'):
                    cells = [c.strip() for c in line.split('|') if c.strip()]
                    for col_idx, value in enumerate(cells, 1):
                        ws.cell(row=row_idx, column=col_idx, value=value)
                    row_idx += 1
                
                row_idx += 1  # 表格间隔
        else:
            # 如果没有表格，将文本分行写入
            lines = markdown_content.split('\n')
            for row_idx, line in enumerate(lines, 1):
                ws.cell(row=row_idx, column=1, value=line)
        
        # 调整列宽
        for column in ws.columns:
            max_length = 0
            column_letter = column[0].column_letter
            for cell in column:
                try:
                    if len(str(cell.value)) > max_length:
                        max_length = len(str(cell.value))
                except:
                    pass
            adjusted_width = min(max_length + 2, 50)
            ws.column_dimensions[column_letter].width = adjusted_width
        
        wb.save(output_path)
        logger.info(f"Excel 文件已生成: {output_path}")
        return True
    except ImportError:
        logger.error("缺少 openpyxl 库")
        raise Exception("缺少 openpyxl 库，请安装: pip install openpyxl")
    except Exception as e:
        logger.error(f"生成 Excel 文件失败: {e}")
        raise


def markdown_to_pptx(markdown_content: str, output_path: str) -> bool:
    """Markdown 转 PPT（提取标题和内容）"""
    try:
        from pptx import Presentation
        from pptx.util import Inches, Pt
        from pptx.enum.text import PP_ALIGN
        import re
        
        prs = Presentation()
        
        # 按标题分割内容
        sections = re.split(r'\n(?=#)', markdown_content)
        
        for section in sections:
            if not section.strip():
                continue
            
            lines = section.split('\n')
            title = ""
            content_lines = []
            
            for line in lines:
                if line.startswith('# '):
                    title = line[2:].strip()
                elif line.startswith('## '):
                    title = line[3:].strip()
                elif line.startswith('### '):
                    title = line[4:].strip()
                elif line.strip() and not line.startswith('```'):
                    # 去除 Markdown 标记
                    clean_line = re.sub(r'\*\*|__|\*|_', '', line)
                    clean_line = re.sub(r'^[-*]\s', '• ', clean_line)
                    content_lines.append(clean_line)
            
            if title or content_lines:
                slide_layout = prs.slide_layouts[1]  # 标题和内容布局
                slide = prs.slides.add_slide(slide_layout)
                
                # 设置标题
                if title:
                    slide.shapes.title.text = title
                
                # 设置内容
                if content_lines:
                    body_shape = slide.placeholders[1]
                    tf = body_shape.text_frame
                    tf.text = content_lines[0]
                    
                    for line in content_lines[1:]:
                        p = tf.add_paragraph()
                        p.text = line
                        p.level = 0
        
        # 如果没有生成任何幻灯片，创建一个默认的
        if len(prs.slides) == 0:
            slide_layout = prs.slide_layouts[6]  # 空白布局
            slide = prs.slides.add_slide(slide_layout)
            textbox = slide.shapes.add_textbox(Inches(1), Inches(1), Inches(8), Inches(6))
            tf = textbox.text_frame
            tf.text = markdown_content[:500]  # 前500字符
        
        prs.save(output_path)
        logger.info(f"PPT 文件已生成: {output_path}")
        return True
    except ImportError:
        logger.error("缺少 python-pptx 库")
        raise Exception("缺少 python-pptx 库，请安装: pip install python-pptx")
    except Exception as e:
        logger.error(f"生成 PPT 文件失败: {e}")
        raise


def main():
    parser = argparse.ArgumentParser(description='反向转换：Markdown 转其他格式')
    parser.add_argument('input', help='输入的 Markdown 文件路径')
    parser.add_argument('--output', '-o', required=True, help='输出文件路径')
    parser.add_argument('--format', '-f', required=True, 
                        choices=['docx', 'xlsx', 'pptx', 'html', 'pdf'],
                        help='输出格式')
    
    args = parser.parse_args()
    
    try:
        # 读取输入文件
        input_path = Path(args.input)
        if not input_path.exists():
            raise FileNotFoundError(f"输入文件不存在: {args.input}")
        
        markdown_content = input_path.read_text(encoding='utf-8')
        
        # 根据格式选择转换函数
        format_converters = {
            'docx': markdown_to_docx,
            'html': markdown_to_html,
            'xlsx': markdown_to_xlsx,
            'pptx': markdown_to_pptx,
        }
        
        if args.format == 'pdf':
            # PDF 先转 HTML，再转 PDF
            html_path = args.output.replace('.pdf', '.html')
            markdown_to_html(markdown_content, html_path)
            
            # 尝试使用 weasyprint 或 pdfkit 转 PDF
            try:
                import pdfkit
                pdfkit.from_file(html_path, args.output)
                Path(html_path).unlink()  # 删除临时 HTML
                logger.info(f"PDF 文件已生成: {args.output}")
            except ImportError:
                # 如果没有 pdfkit，直接返回 HTML
                logger.warning("缺少 pdfkit 库，返回 HTML 格式")
                args.output = html_path
        else:
            converter = format_converters.get(args.format)
            if not converter:
                raise ValueError(f"不支持的格式: {args.format}")
            
            converter(markdown_content, args.output)
        
        # 输出成功结果
        result = {
            'success': True,
            'output_path': args.output,
            'format': args.format
        }
        
    except Exception as e:
        logger.error(f"转换失败: {e}")
        result = {
            'success': False,
            'error': str(e)
        }
    
    # 输出 JSON 结果
    sys.stdout.write(json.dumps(result, ensure_ascii=False, indent=2))
    sys.stdout.write('\n')
    sys.stdout.flush()
    
    # 根据成功与否设置退出码
    sys.exit(0 if result.get('success') else 1)


if __name__ == '__main__':
    main()
