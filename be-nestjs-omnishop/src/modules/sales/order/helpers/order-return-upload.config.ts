import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic']);
const ALLOWED_IMAGE_MIMES = /^image\/(jpeg|jpg|png|webp|avif|heic)$/i;
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.mov', '.avi', '.webm', '.mkv']);
const ALLOWED_VIDEO_MIMES = /^video\/(mp4|quicktime|x-msvideo|webm|x-matroska)$/i;

export function createOrderReturnUploadOptions(): MulterOptions {
  const uploadDir = path.join(process.cwd(), 'uploads', 'returns');

  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname).toLowerCase();
        const isVideo = file.fieldname === 'returnVideo';
        const prefix = isVideo ? 'return-video' : 'return-img';
        const fallbackExt = isVideo ? '.mp4' : '.jpg';
        cb(null, `${prefix}-${uniqueSuffix}${ext || fallbackExt}`);
      },
    }),
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (file.fieldname === 'returnVideo') {
        const ok = ALLOWED_VIDEO_EXTS.has(ext) && ALLOWED_VIDEO_MIMES.test(file.mimetype);
        if (!ok) {
          cb(new BadRequestException('Chỉ chấp nhận định dạng video (mp4, mov, avi, webm, mkv)'), false);
          return;
        }
        cb(null, true);
        return;
      }

      const ok = ALLOWED_IMAGE_EXTS.has(ext) && ALLOWED_IMAGE_MIMES.test(file.mimetype);
      if (!ok) {
        cb(new BadRequestException('Chỉ chấp nhận định dạng ảnh hợp lệ cho yêu cầu trả hàng'), false);
        return;
      }
      cb(null, true);
    },
    limits: { fileSize: 50 * 1024 * 1024 },
  };
}
