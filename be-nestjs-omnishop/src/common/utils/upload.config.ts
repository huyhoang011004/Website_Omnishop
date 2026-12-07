import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

/**
 * Tạo cấu hình Multer an toàn cho upload ảnh: lọc MIME + extension và giới hạn dung lượng.
 */
export function createImageUploadOptions(
  subDir: string,
  filePrefix: string,
  maxSizeMB = 5,
): MulterOptions {
  const uploadDir = path.join(process.cwd(), 'uploads', subDir);

  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = ALLOWED_IMAGE_EXTENSIONS.has(ext) ? ext : '.jpg';
        cb(null, `${filePrefix}-${uniqueSuffix}${safeExt}`);
      },
    }),
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const mimeOk = ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase());
      const extOk = ALLOWED_IMAGE_EXTENSIONS.has(ext);
      if (!mimeOk || !extOk) {
        cb(
          new BadRequestException('Chỉ chấp nhận file ảnh định dạng jpg, jpeg, png, webp, avif'),
          false,
        );
        return;
      }
      cb(null, true);
    },
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  };
}
