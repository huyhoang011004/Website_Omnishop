import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';

export type AllowedMediaKind = 'image' | 'video';

interface CompressImageOptions {
  maxWidth?: number;
  maxSizeMB?: number;
}

/**
 * Dịch vụ xử lý media (kiểm tra magic bytes, nén ảnh Sharp, nén video FFmpeg, xóa file cũ).
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  /**
   * Kiểm tra magic bytes thực tế của file để ngăn giả mạo phần mở rộng.
   */
  async validateMagicBytes(
    filePath: string,
    allowedKinds: AllowedMediaKind[] = ['image'],
  ): Promise<boolean> {
    const fd = await fs.promises.open(filePath, 'r');
    try {
      const buffer = Buffer.alloc(16);
      const { bytesRead } = await fd.read(buffer, 0, 16, 0);
      if (bytesRead < 4) {
        return false;
      }

      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';
      const isAvi =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'AVI ';
      const isEbml =
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3;
      const isFtyp = buffer.subarray(4, 8).toString('ascii') === 'ftyp';
      const majorBrand = buffer.subarray(8, 12).toString('ascii');
      const isAvif = isFtyp && (majorBrand === 'avif' || majorBrand === 'avis');
      const isHeic =
        isFtyp &&
        (majorBrand === 'heic' ||
          majorBrand === 'heix' ||
          majorBrand === 'hevc' ||
          majorBrand === 'mif1');
      const isVideoMp4OrMov = isFtyp && !isAvif && !isHeic;

      if (allowedKinds.includes('image') && (isJpeg || isPng || isWebp || isAvif || isHeic)) {
        return true;
      }
      if (allowedKinds.includes('video') && (isVideoMp4OrMov || isEbml || isAvi)) {
        return true;
      }
      return false;
    } finally {
      await fd.close();
    }
  }

  async ensureValidMedia(
    filePath: string,
    allowedKinds: AllowedMediaKind[] = ['image'],
  ): Promise<void> {
    const isValid = await this.validateMagicBytes(filePath, allowedKinds);
    if (!isValid) {
      await this.deleteFileIfExists(filePath);
      throw new BadRequestException('Định dạng file không hợp lệ hoặc bị hỏng');
    }
  }

  async reencodeImageInPlace(
    filePath: string,
    options: CompressImageOptions = {},
  ): Promise<void> {
    const tempPath = `${filePath}.tmp${path.extname(filePath).toLowerCase()}`;
    try {
      await this.compressImage(filePath, tempPath, options);
      await fs.promises.rename(tempPath, filePath);
    } catch (error) {
      await this.deleteFileIfExists(tempPath);
      await this.deleteFileIfExists(filePath);
      throw new BadRequestException(
        error instanceof Error ? `Không thể xử lý ảnh tải lên: ${error.message}` : 'Ảnh không hợp lệ',
      );
    }
  }

  async compressImage(
    inputPath: string,
    outputPath: string,
    options: CompressImageOptions = {},
  ): Promise<void> {
    const maxWidth = options.maxWidth ?? 1080;
    const maxBytes = (options.maxSizeMB ?? 2) * 1024 * 1024;
    const ext = path.extname(outputPath).toLowerCase();

    if (ext === '.png') {
      await sharp(inputPath)
        .resize({ width: maxWidth, withoutEnlargement: true })
        .png({ quality: 80 })
        .toFile(outputPath);
      return;
    }

    if (ext === '.webp') {
      await sharp(inputPath)
        .resize({ width: maxWidth, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(outputPath);
      return;
    }

    if (ext === '.avif') {
      await sharp(inputPath)
        .resize({ width: maxWidth, withoutEnlargement: true })
        .avif({ quality: 65 })
        .toFile(outputPath);
      return;
    }

    let quality = 80;
    let width = maxWidth;
    let buffer = await sharp(inputPath)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    while (buffer.length > maxBytes && quality > 20) {
      quality -= 10;
      buffer = await sharp(inputPath)
        .resize({ width, withoutEnlargement: true })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    }

    while (buffer.length > maxBytes && width > 200) {
      width = Math.round(width * 0.75);
      buffer = await sharp(inputPath)
        .resize({ width, withoutEnlargement: true })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    }

    await fs.promises.writeFile(outputPath, buffer);
  }

  async compressVideo(inputPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v libx264',
          '-vf scale=1280:720:force_original_aspect_ratio=decrease',
          '-preset medium',
          '-crf 28',
          '-t 60',
          '-movflags +faststart',
          '-c:a aac',
          '-b:a 128k',
        ])
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', async (err: Error) => {
          this.logger.warn(`FFmpeg nén video thất bại, giữ file gốc: ${err.message}`);
          await fs.promises.copyFile(inputPath, outputPath);
          resolve();
        })
        .run();
    });
  }

  async getVideoDuration(filePath: string): Promise<number> {
    return new Promise((resolve) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          resolve(0);
          return;
        }
        resolve(metadata?.format?.duration ?? 0);
      });
    });
  }

  async deleteFileIfExists(relativeOrAbsolutePath: string): Promise<void> {
    if (!relativeOrAbsolutePath) {
      return;
    }
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const resolved = relativeOrAbsolutePath.startsWith('/uploads/')
      ? path.resolve(process.cwd(), relativeOrAbsolutePath.slice(1))
      : path.isAbsolute(relativeOrAbsolutePath)
        ? path.resolve(relativeOrAbsolutePath)
        : path.resolve(process.cwd(), relativeOrAbsolutePath);

    if (!resolved.startsWith(`${uploadsRoot}${path.sep}`)) {
      this.logger.warn(`Từ chối xóa file ngoài thư mục uploads: ${resolved}`);
      return;
    }

    try {
      await fs.promises.unlink(resolved);
    } catch {
      // File không tồn tại hoặc đã bị xóa trước đó
    }
  }
}
