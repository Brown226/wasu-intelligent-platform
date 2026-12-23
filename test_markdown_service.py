import requests
import os

BASE_URL = "http://localhost:8000"

def test_convert():
    print("=" * 60)
    print("测试 /convert 接口（文档转Markdown）")
    print("=" * 60)
    
    docx_file = r"e:\工作\公司智能化网站\智能辅助设计平台-软件说明书.docx"
    
    if not os.path.exists(docx_file):
        print(f"错误：文件不存在 - {docx_file}")
        return False
    
    try:
        with open(docx_file, 'rb') as f:
            files = {'file': (os.path.basename(docx_file), f, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}
            
            print(f"正在上传文件: {docx_file}")
            print(f"请求URL: {BASE_URL}/convert")
            
            response = requests.post(
                f"{BASE_URL}/convert",
                files=files,
                timeout=30
            )
            
            print(f"响应状态码: {response.status_code}")
            print(f"响应头: {dict(response.headers)}")
            
            if response.status_code == 200:
                print("\n转换成功！")
                print("Markdown内容预览（前500字符）：")
                print("-" * 60)
                print(response.text[:500])
                print("-" * 60)
                
                # 保存结果到文件
                output_file = r"e:\工作\公司智能化网站\backend\test_output.md"
                with open(output_file, 'w', encoding='utf-8') as out_f:
                    out_f.write(response.text)
                print(f"\n完整结果已保存到: {output_file}")
                return True
            else:
                print(f"\n转换失败！")
                print(f"错误响应: {response.text}")
                return False
                
    except requests.exceptions.Timeout:
        print("错误：请求超时")
        return False
    except requests.exceptions.ConnectionError:
        print("错误：无法连接到服务，请确认服务是否在运行")
        return False
    except Exception as e:
        print(f"错误：{str(e)}")
        return False

def test_reverse_convert():
    print("\n" + "=" * 60)
    print("测试 /reverse-convert 接口（Markdown转文档）")
    print("=" * 60)
    
    md_file = r"e:\工作\公司智能化网站\backend\test_output.md"
    
    if not os.path.exists(md_file):
        print(f"错误：文件不存在 - {md_file}")
        return False
    
    try:
        with open(md_file, 'rb') as f:
            files = {'file': (os.path.basename(md_file), f, 'text/markdown')}
            data = {'output_format': 'docx'}
            
            print(f"正在上传文件: {md_file}")
            print(f"请求URL: {BASE_URL}/reverse-convert")
            print(f"输出格式: docx")
            
            response = requests.post(
                f"{BASE_URL}/reverse-convert",
                files=files,
                data=data,
                timeout=30
            )
            
            print(f"响应状态码: {response.status_code}")
            print(f"响应头: {dict(response.headers)}")
            
            if response.status_code == 200:
                print("\n转换成功！")
                
                # 检查响应类型
                content_type = response.headers.get('Content-Type', '')
                print(f"响应内容类型: {content_type}")
                
                # 保存结果到文件
                output_file = r"e:\工作\公司智能化网站\backend\test_output.docx"
                with open(output_file, 'wb') as out_f:
                    out_f.write(response.content)
                print(f"结果已保存到: {output_file}")
                print(f"文件大小: {len(response.content)} 字节")
                return True
            else:
                print(f"\n转换失败！")
                print(f"错误响应: {response.text}")
                return False
                
    except requests.exceptions.Timeout:
        print("错误：请求超时")
        return False
    except requests.exceptions.ConnectionError:
        print("错误：无法连接到服务，请确认服务是否在运行")
        return False
    except Exception as e:
        print(f"错误：{str(e)}")
        return False

def test_health():
    print("=" * 60)
    print("测试服务健康状态")
    print("=" * 60)
    
    try:
        response = requests.get(f"{BASE_URL}/", timeout=5)
        print(f"响应状态码: {response.status_code}")
        print(f"响应内容: {response.text}")
        return response.status_code == 200
    except Exception as e:
        print(f"错误：{str(e)}")
        return False

if __name__ == "__main__":
    print("Markdown服务接口测试脚本")
    print(f"服务地址: {BASE_URL}")
    print(f"API文档: {BASE_URL}/docs")
    print()
    
    # 测试健康状态
    health_ok = test_health()
    print()
    
    # 测试convert接口
    convert_ok = test_convert()
    print()
    
    # 测试reverse-convert接口
    reverse_ok = test_reverse_convert()
    print()
    
    # 总结
    print("=" * 60)
    print("测试总结")
    print("=" * 60)
    print(f"健康检查: {'✓ 通过' if health_ok else '✗ 失败'}")
    print(f"convert接口: {'✓ 通过' if convert_ok else '✗ 失败'}")
    print(f"reverse-convert接口: {'✓ 通过' if reverse_ok else '✗ 失败'}")
    print("=" * 60)
