import * as fs from 'fs';
import { ImageStateInput } from '../dto/create-product.dto';
import { ProductImage } from '../schemas/product.schema';

export function buildProductImages(
  name: string,
  baseUrl: string,
  imagesState: ImageStateInput[] | undefined,
  files: Express.Multer.File[],
): ProductImage[] | undefined {
  const fileMap: Record<number, string> = {};
  for (const file of files) {
    const match = file.originalname.match(/^prodimg_(\d+)_/);
    if (match) {
      fileMap[Number(match[1])] = `/uploads/products/${file.filename}`;
    }
  }

  if (imagesState && imagesState.length > 0) {
    const result: ProductImage[] = [];
    for (const item of imagesState) {
      if (item.type === 'url' && item.url) {
        const cleanUrl = item.url.startsWith(baseUrl)
          ? item.url.replace(baseUrl, '')
          : item.url;
        result.push({
          url: cleanUrl,
          isUploaded: cleanUrl.startsWith('/uploads/'),
          isThumbnail: result.length === 0,
          alt: name,
        });
      } else if (item.type === 'file' && item.fileIndex !== undefined) {
        const uploadedPath = fileMap[item.fileIndex];
        if (uploadedPath) {
          result.push({
            url: uploadedPath,
            isUploaded: true,
            isThumbnail: result.length === 0,
            alt: name,
          });
        }
      }
    }
    return result;
  }

  if (files.length > 0) {
    return files.map((file, idx) => ({
      url: `/uploads/products/${file.filename}`,
      isUploaded: true,
      isThumbnail: idx === 0,
      alt: name,
    }));
  }

  return undefined;
}

export function buildVariantImageMap(files: Express.Multer.File[]): Record<number, string> {
  const map: Record<number, string> = {};
  for (const file of files) {
    const match = file.originalname.match(/^variant_(\d+)_/);
    if (match) {
      map[Number(match[1])] = `/uploads/products/${file.filename}`;
    }
  }
  return map;
}

export function cleanupUploadedFiles(
  files: Express.Multer.File[],
  onWarn?: (filePath: string, error: unknown) => void,
): void {
  for (const file of files) {
    if (file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        onWarn?.(file.path, err);
      }
    }
  }
}
