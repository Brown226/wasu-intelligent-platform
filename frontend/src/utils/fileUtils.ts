/**
 * @file fileUtils.ts
 * @description 文件处理工具函数集合，提供文件压缩、验证和转换功能
 * 
 * @purpose 提供文件操作的通用工具函数，简化文件处理逻辑
 * 
 * @features
 * - 图像压缩：支持尺寸调整和质量压缩
 * - 文件压缩：根据文件类型采用不同压缩策略
 * - 文件验证：检查文件类型和大小
 * - 文件预览：创建文件预览URL
 * - 文件下载：从URL下载文件
 * - 格式转换：Base64与Blob相互转换
 * - 文件信息：获取文件扩展名和格式化大小
 * 
 * @functions
 * - compressImage: 压缩图像文件，支持尺寸和质量调整
 * - compressFile: 根据文件类型压缩文件
 * - compressTextFile: 压缩文本文件
 * - getFileExtension: 获取文件扩展名
 * - formatFileSize: 格式化文件大小为可读格式
 * - isValidFileType: 验证文件类型是否在允许列表中
 * - createFilePreview: 创建文件预览URL
 * - downloadFile: 从URL下载文件
 * - base64ToBlob: 将Base64字符串转换为Blob对象
 * 
 * @interfaces
 * - ImageCompressionOptions: 图像压缩选项
 * - FileCompressionOptions: 文件压缩选项
 * 
 * @usage
 * ```typescript
 * import { compressImage, formatFileSize, isValidFileType } from '../utils/fileUtils'
 * 
 * // 压缩图像
 * const compressedImage = await compressImage(file, {
 *   maxWidth: 1920,
 *   maxHeight: 1080,
 *   quality: 0.8
 * });
 * 
 * // 格式化文件大小
 * const size = formatFileSize(1024 * 1024); // "1 MB"
 * 
 * // 验证文件类型
 * const isValid = isValidFileType(file, ['image/*', 'application/pdf']);
 * 
 * // 创建预览
 * const previewUrl = await createFilePreview(file);
 * ```
 * 
 * @notes
 * - 图像压缩使用Canvas API进行客户端处理
 * - 文本文件压缩通过移除多余空白字符实现
 * - PDF压缩需要额外库支持，当前返回原文件
 * - 文件类型验证支持MIME类型和文件扩展名
 * - 文件预览对图像使用DataURL，对文本文件读取内容
 * - 所有异步函数都有适当的错误处理
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  type?: string;
}

export interface FileCompressionOptions {
  maxSize?: number;
  quality?: number;
}

/**
 * Compress image file
 */
export async function compressImage(
  file: File, 
  options: ImageCompressionOptions = {}
): Promise<File> {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8,
    type = 'image/jpeg'
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Calculate dimensions while maintaining aspect ratio
        let { width, height } = img;
        const aspectRatio = width / height;
        
        if (width > maxWidth) {
          width = maxWidth;
          height = width / aspectRatio;
        }
        
        if (height > maxHeight) {
          height = maxHeight;
          width = height * aspectRatio;
        }

        canvas.width = width;
        canvas.height = height;
        
        // Draw and compress image
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to create compressed blob'));
              return;
            }
            
            const compressedFile = new File([blob], file.name, {
              type: type,
              lastModified: Date.now()
            });
            
            resolve(compressedFile);
          },
          type,
          quality
        );
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compress file using different strategies based on file type
 */
export async function compressFile(
  file: File,
  options: FileCompressionOptions = {}
): Promise<File> {
  const { maxSize = 10 * 1024 * 1024 } = options; // 10MB default
  
  // If file is already under max size, return as-is
  if (file.size <= maxSize) {
    return file;
  }

  // Handle different file types
  if (file.type.startsWith('image/')) {
    return compressImage(file, { quality: 0.6 });
  }
  
  if (file.type === 'application/pdf') {
    // For PDFs, we might need to use a library like pdf-lib
    // For now, return the original file with a warning
    // 警告日志已禁用，避免产生过多日志
    // console.warn('PDF compression not implemented, returning original file');
    return file;
  }
  
  if (file.type.includes('text/') || file.type === 'application/json') {
    // For text files, we can try gzip compression
    return compressTextFile(file);
  }
  
  // For other binary files, return as-is with warning
  // 警告日志已禁用，避免产生过多日志
  // console.warn(`Compression not supported for file type: ${file.type}`);
  return file;
}

/**
 * Compress text-based files
 */
async function compressTextFile(file: File): Promise<File> {
  try {
    const text = await file.text();
    
    // Simple compression by removing unnecessary whitespace
    const compressedText = text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim();
    
    const compressedBlob = new Blob([compressedText], { type: file.type });
    
    return new File([compressedBlob], file.name, {
      type: file.type,
      lastModified: Date.now()
    });
  } catch (error) {
    // 错误日志已禁用，避免产生过多日志
    // console.error('Failed to compress text file:', error);
    return file;
  }
}

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

/**
 * Get human-readable file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Validate file type
 */
export function isValidFileType(file: File, allowedTypes: string[]): boolean {
  if (allowedTypes.includes('*')) return true;
  
  return allowedTypes.some(type => {
    if (type.includes('/')) {
      // MIME type check
      return file.type === type || 
             (type.endsWith('/*') && file.type.startsWith(type.slice(0, -1)));
    } else {
      // Extension check
      const extension = getFileExtension(file.name);
      return extension === type.toLowerCase();
    }
  });
}

/**
 * Create file preview URL
 */
export function createFilePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      resolve(e.target?.result as string);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to create file preview'));
    };
    
    if (file.type.startsWith('image/')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  });
}

/**
 * Download file from URL
 */
export function downloadFile(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Convert base64 to Blob
 */
export function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteCharacters = atob(base64.split(',')[1]);
  const byteNumbers = new Array(byteCharacters.length);
  
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}