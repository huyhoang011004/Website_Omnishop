import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { SettingsService } from '../../modules/settings/settings.service';

export const OTP_TTL_MINUTES = 5;

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n"]/g, '').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface EmailBranding {
  storeName: string;
  hotline: string;
  primaryColor: string;
}

/**
 * Dịch vụ gửi email qua Nodemailer (chỉ gửi trực tiếp tới người nhận, không CC admin).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly senderAddress: string | undefined;
  private readonly fallbackSenderName: string;

  constructor(
    private readonly configService: ConfigService,
    @Optional() private readonly settingsService?: SettingsService,
  ) {
    const user =
      this.configService.get<string>('GMAIL_USER') ||
      this.configService.get<string>('GMAIL_ADMIN');
    const pass =
      this.configService.get<string>('GMAIL_PASS') ||
      this.configService.get<string>('GMAIL_APP_PASSWORD');

    this.senderAddress = user;
    this.fallbackSenderName =
      this.configService.get<string>('EMAIL_FROM_NAME')?.trim() || 'OmniShop';
    this.transporter =
      user && pass
        ? nodemailer.createTransport({
            service: 'gmail',
            auth: { user, pass },
          })
        : null;
  }

  private async resolveBranding(): Promise<EmailBranding> {
    if (this.settingsService) {
      try {
        const settings = await this.settingsService.getPublicSettings();
        return {
          storeName: settings.storeName?.trim() || this.fallbackSenderName,
          hotline: settings.hotline?.trim() || '1800.6018',
          primaryColor: settings.primaryColor?.trim() || '#be1e2d',
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Không thể đọc StoreSettings cho email, dùng fallback: ${message}`);
      }
    }

    return {
      storeName: this.fallbackSenderName,
      hotline: this.configService.get<string>('STORE_HOTLINE')?.trim() || '1800.6018',
      primaryColor: '#be1e2d',
    };
  }

  async sendOTPEmail(
    toEmail: string,
    otpCode: string,
    purpose: 'signup' | 'reset-password' = 'signup',
  ): Promise<void> {
    if (!this.transporter || !this.senderAddress) {
      this.logger.warn(`Email transporter chưa cấu hình; bỏ qua gửi OTP tới ${toEmail}`);
      return;
    }

    const branding = await this.resolveBranding();
    const safeStoreName = escapeHtml(branding.storeName);
    const safeHotline = escapeHtml(branding.hotline);
    const headerStoreName = sanitizeHeaderValue(branding.storeName) || 'OmniShop';
    const title =
      purpose === 'reset-password'
        ? `Mã OTP đặt lại mật khẩu - ${headerStoreName}`
        : `Mã xác thực tài khoản (OTP) - ${headerStoreName}`;
    const description =
      purpose === 'reset-password'
        ? `Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản ${safeStoreName}.`
        : `Cảm ơn bạn đã đăng ký tài khoản tại hệ thống ${safeStoreName}.`;

    await this.transporter.sendMail({
      from: `"${headerStoreName}" <${this.senderAddress}>`,
      to: toEmail,
      subject: title,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: ${branding.primaryColor}; text-align: center; text-transform: uppercase;">${safeStoreName}</h2>
          <p>Xin chào,</p>
          <p>${description}</p>
          <p>Mã xác thực (OTP) của bạn là:</p>
          <div style="text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: ${branding.primaryColor}; background: #fff5f5; padding: 10px 20px; border: 1px dashed ${branding.primaryColor}; border-radius: 5px;">
              ${otpCode}
            </span>
          </div>
          <p>Mã này có hiệu lực trong vòng <strong>${OTP_TTL_MINUTES} phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
          <p style="font-size: 13px; color: #555;">Cần hỗ trợ? Liên hệ hotline <strong>${safeHotline}</strong>.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #888; text-align: center;">Đây là email tự động từ ${safeStoreName}, vui lòng không phản hồi.</p>
        </div>
      `,
    });
  }
}
