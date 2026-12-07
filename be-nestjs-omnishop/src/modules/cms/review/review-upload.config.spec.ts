import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { MediaService } from '../../../common/utils/media.service';
import { processReviewVideo } from './review-media.util';
import { createReviewUploadOptions } from './review-upload.config';

describe('review-upload.config [Security Spec-locked]', () => {
  it('chặn file .html và .svg giả mạo MIME image/png', async () => {
    const options = createReviewUploadOptions();
    const filter = options.fileFilter!;

    for (const filename of ['xss.html', 'xss.svg']) {
      await new Promise<void>((resolve) => {
        filter(
          {} as never,
          {
            fieldname: 'reviewImages',
            originalname: filename,
            mimetype: 'image/png',
          } as Express.Multer.File,
          (err, acceptFile) => {
            expect(err).toBeTruthy();
            expect(acceptFile).toBe(false);
            resolve();
          },
        );
      });
    }
  });

  it('chặn file .html giả mạo MIME video/mp4 ở reviewVideo', async () => {
    const options = createReviewUploadOptions();
    const filter = options.fileFilter!;

    await new Promise<void>((resolve) => {
      filter(
        {} as never,
        {
          fieldname: 'reviewVideo',
          originalname: 'payload.html',
          mimetype: 'video/mp4',
        } as Express.Multer.File,
        (err, acceptFile) => {
          expect(err).toBeTruthy();
          expect(acceptFile).toBe(false);
          resolve();
        },
      );
    });
  });

  it('MediaService.validateMagicBytes nhận diện đúng WebM, AVI, HEIC và từ chối SVG giả mạo', async () => {
    const mediaService = new MediaService();
    const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'ddv-magic-'));
    try {
      const webmFile = path.join(tmpDir, 'clip.webm');
      await fs.promises.writeFile(webmFile, Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]));
      expect(await mediaService.validateMagicBytes(webmFile, ['video'])).toBe(true);

      const aviFile = path.join(tmpDir, 'clip.avi');
      await fs.promises.writeFile(aviFile, Buffer.from('RIFF1234AVI LIST'));
      expect(await mediaService.validateMagicBytes(aviFile, ['video'])).toBe(true);

      const heicFile = path.join(tmpDir, 'photo.heic');
      const heicBuf = Buffer.alloc(16);
      heicBuf.write('ftypheic', 4, 'ascii');
      await fs.promises.writeFile(heicFile, heicBuf);
      expect(await mediaService.validateMagicBytes(heicFile, ['image'])).toBe(true);
      expect(await mediaService.validateMagicBytes(heicFile, ['video'])).toBe(false);

      const svgFake = path.join(tmpDir, 'fake.jpg');
      await fs.promises.writeFile(svgFake, '<svg onload="alert(1)"></svg>');
      expect(await mediaService.validateMagicBytes(svgFake, ['image'])).toBe(false);
    } finally {
      await fs.promises.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('processReviewVideo nén video .mp4 qua file tạm khác đường dẫn gốc (tránh FFmpeg ghi đè chính nó)', async () => {
    const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'ddv-rev-vid-'));
    try {
      const inputPath = path.join(tmpDir, 'review-video-123.mp4');
      await fs.promises.writeFile(inputPath, Buffer.from('0000ftypisom0000'));

      const fakeMedia = {
        ensureValidMedia: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
        compressVideo: jest.fn(async (src: string, dst: string) => {
          expect(src).toBe(inputPath);
          expect(dst).not.toBe(src);
          await fs.promises.writeFile(dst, Buffer.from('compressed-mp4'));
        }),
      } as unknown as MediaService;

      const url = await processReviewVideo(fakeMedia, new Logger('Test'), {
        path: inputPath,
        filename: 'review-video-123.mp4',
        originalname: 'clip.mp4',
      } as Express.Multer.File);

      expect(url).toBe('/uploads/reviews/review-video-123.mp4');
      const content = await fs.promises.readFile(inputPath, 'utf8');
      expect(content).toBe('compressed-mp4');
    } finally {
      await fs.promises.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
