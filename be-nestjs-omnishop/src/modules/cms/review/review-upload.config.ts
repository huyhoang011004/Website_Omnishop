import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic']);
const ALLOWED_IMAGE_MIMES = /^image\/(jpeg|jpg|png|webp|avif|heic)$/i;

const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.avi', '.webm', '.mkv']);
const ALLOWED_VIDEO_MIMES = /^video\/(mp4|quicktime|x-msvideo|webm|x-matroska)$/i;

/**
 * Tạo cấu hình Multer cho upload ảnh (tối đa 6) và video (tối đa 1) của review.
 */
export function createReviewUploadOptions(): MulterOptions {
  const uploadDir = path.join(process.cwd(), 'uploads', 'reviews');

  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname).toLowerCase();
        const prefix = file.fieldname === 'reviewVideo' ? 'review-video' : 'review-img';
        const fallbackExt = file.fieldname === 'reviewVideo' ? '.mp4' : '.jpg';
        cb(null, `${prefix}-${uniqueSuffix}${ext || fallbackExt}`);
      },
    }),
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();

      if (file.fieldname === 'reviewVideo') {
        const ok = ALLOWED_VIDEO_EXTENSIONS.has(ext) && ALLOWED_VIDEO_MIMES.test(file.mimetype);
        if (!ok) {
          cb(
            new BadRequestException('Chỉ chấp nhận định dạng video (mp4, mov, avi, webm, mkv)'),
            false,
          );
          return;
        }
        cb(null, true);
        return;
      }

      if (file.fieldname === 'reviewImages') {
        const ok = ALLOWED_IMAGE_EXTENSIONS.has(ext) && ALLOWED_IMAGE_MIMES.test(file.mimetype);
        if (!ok) {
          cb(new BadRequestException('Chỉ chấp nhận định dạng ảnh'), false);
          return;
        }
        cb(null, true);
        return;
      }

      cb(new BadRequestException('Trường file upload không hợp lệ'), false);
    },
    limits: {
      fileSize: 200 * 1024 * 1024,
    },
  };
}
