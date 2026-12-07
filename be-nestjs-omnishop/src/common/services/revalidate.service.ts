import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface RevalidatePayload {
  tags?: string[];
  paths?: string[];
  type?: string;
}

/**
 * Gọi bất đồng bộ endpoint revalidate của Next.js Storefront khi dữ liệu public thay đổi.
 * Không ném lỗi nếu Storefront đang offline để tránh làm gián đoạn thao tác admin.
 */
@Injectable()
export class RevalidateService {
  private readonly logger = new Logger(RevalidateService.name);

  constructor(private readonly configService: ConfigService) {}

  private resolveRevalidateUrl(): string | null {
    const explicitUrl = this.configService.get<string>('FE_SHOP_REVALIDATE_URL')?.trim();
    if (explicitUrl) {
      return explicitUrl;
    }
    const clientUrl = this.configService.get<string>('CLIENT_URL')?.trim();
    if (clientUrl) {
      return `${clientUrl.replace(/\/+$/, '')}/api/revalidate`;
    }
    return null;
  }

  async revalidate(payload: RevalidatePayload): Promise<void> {
    const url = this.resolveRevalidateUrl();
    if (!url) {
      return;
    }

    const secret = this.configService.get<string>('REVALIDATE_SECRET')?.trim();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (secret) {
      headers['x-revalidate-secret'] = secret;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000),
      });

      if (!response.ok) {
        this.logger.warn(`Revalidate Next.js trả về HTTP ${response.status} tại ${url}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Không thể gọi revalidate Next.js (${url}): ${message}`);
    }
  }
}
