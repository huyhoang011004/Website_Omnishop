import { BadRequestException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import type { MediaService } from '../../../common/utils/media.service';

export function cleanupReviewUploadedFiles(files?: {
  reviewImages?: Express.Multer.File[];
  reviewVideo?: Express.Multer.File[];
}): void {
  const all = [...(files?.reviewImages ?? []), ...(files?.reviewVideo ?? [])];
  for (const file of all) {
    if (file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Bỏ qua lỗi xóa file tạm
      }
    }
  }
}

export async function processReviewImages(
  mediaService: MediaService,
  logger: Logger,
  uploadedFiles?: Express.Multer.File[],
  bodyImages?: string[],
): Promise<string[]> {
  if (!uploadedFiles || uploadedFiles.length === 0) {
    return bodyImages ?? [];
  }
  if (uploadedFiles.length > 6) {
    cleanupReviewUploadedFiles({ reviewImages: uploadedFiles });
    throw new BadRequestException('Tối đa 6 ảnh cho mỗi đánh giá');
  }

  return Promise.all(
    uploadedFiles.map(async (file) => {
      await mediaService.ensureValidMedia(file.path, ['image']);
      const dir = path.dirname(file.path);
      const baseName = path.basename(file.filename, path.extname(file.filename));
      const outputFilename = `${baseName}.jpg`;
      const tempOutputPath = path.join(dir, `${baseName}.tmp.jpg`);
      const finalOutputPath = path.join(dir, outputFilename);

      try {
        await mediaService.compressImage(file.path, tempOutputPath, {
          maxWidth: 1080,
          maxSizeMB: 2,
        });
        if (fs.existsSync(file.path)) {
          await fs.promises.unlink(file.path);
        }
        await fs.promises.rename(tempOutputPath, finalOutputPath);
        return `/uploads/reviews/${outputFilename}`;
      } catch (err) {
        if (fs.existsSync(tempOutputPath)) {
          await fs.promises.unlink(tempOutputPath).catch(() => undefined);
        }
        if (fs.existsSync(file.path)) {
          await fs.promises.unlink(file.path).catch(() => undefined);
        }
        logger.warn(`Nén ảnh review thất bại: ${String(err)}`);
        throw new BadRequestException('Không thể xử lý tệp ảnh tải lên');
      }
    }),
  );
}

export async function processReviewVideo(
  mediaService: MediaService,
  logger: Logger,
  videoFile?: Express.Multer.File,
): Promise<string | null> {
  if (!videoFile) {
    return null;
  }

  await mediaService.ensureValidMedia(videoFile.path, ['video']);
  const dir = path.dirname(videoFile.path);
  const baseName = path.basename(videoFile.filename, path.extname(videoFile.filename));
  const outputFilename = `${baseName}.mp4`;
  const tempOutputPath = path.join(dir, `${baseName}.tmp.mp4`);
  const finalOutputPath = path.join(dir, outputFilename);

  try {
    await mediaService.compressVideo(videoFile.path, tempOutputPath);
    if (fs.existsSync(videoFile.path)) {
      await fs.promises.unlink(videoFile.path);
    }
    await fs.promises.rename(tempOutputPath, finalOutputPath);
    return `/uploads/reviews/${outputFilename}`;
  } catch (err) {
    if (fs.existsSync(tempOutputPath)) {
      await fs.promises.unlink(tempOutputPath).catch(() => undefined);
    }
    if (fs.existsSync(videoFile.path)) {
      await fs.promises.unlink(videoFile.path).catch(() => undefined);
    }
    logger.warn(`Nén video review thất bại: ${String(err)}`);
    throw new BadRequestException('Không thể xử lý tệp video tải lên');
  }
}
