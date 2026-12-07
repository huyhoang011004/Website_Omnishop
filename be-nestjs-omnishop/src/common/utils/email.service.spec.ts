import { jest } from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import type { SettingsService } from '../../modules/settings/settings.service';
import type { EmailService as EmailServiceType } from './email.service';

const sendMailMock = jest.fn<(payload: Record<string, unknown>) => Promise<void>>(
  async () => undefined,
);

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

jest.unstable_mockModule('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: sendMailMock,
  })),
}));

let EmailServiceCtor: typeof EmailServiceType;

beforeAll(async () => {
  ({ EmailService: EmailServiceCtor } = await import('./email.service'));
});

describe('EmailService', () => {
  beforeEach(() => {
    sendMailMock.mockClear();
  });

  it('sử dụng storeName, hotline và primaryColor từ StoreSettings khi gửi OTP', async () => {
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'GMAIL_USER') return 'noreply@shop.vn';
        if (key === 'GMAIL_PASS') return 'secret';
        return undefined;
      }),
    } as unknown as ConfigService;

    const settingsService = {
      getPublicSettings: jest.fn(async () => ({
        storeName: 'Aurora Cosmetics',
        hotline: '1900.8888',
        primaryColor: '#db2777',
      })),
    } as unknown as SettingsService;

    const emailService = new EmailServiceCtor(configService, settingsService);
    await emailService.sendOTPEmail('user@example.com', '123456', 'signup');

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mailArgs = sendMailMock.mock.calls[0]?.[0] as unknown as {
      from: string;
      subject: string;
      html: string;
    };
    expect(mailArgs.from).toBe('"Aurora Cosmetics" <noreply@shop.vn>');
    expect(mailArgs.subject).toContain('Aurora Cosmetics');
    expect(mailArgs.html).toContain('Aurora Cosmetics');
    expect(mailArgs.html).toContain('1900.8888');
    expect(mailArgs.html).toContain('#db2777');
    expect(mailArgs.html).not.toContain('Di Động Việt');
  });

  it('fallback về EMAIL_FROM_NAME khi không có SettingsService', async () => {
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'GMAIL_USER') return 'noreply@shop.vn';
        if (key === 'GMAIL_PASS') return 'secret';
        if (key === 'EMAIL_FROM_NAME') return 'OmniStore';
        return undefined;
      }),
    } as unknown as ConfigService;

    const emailService = new EmailServiceCtor(configService);
    await emailService.sendOTPEmail('user@example.com', '654321', 'reset-password');

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mailArgs = sendMailMock.mock.calls[0]?.[0] as unknown as {
      from: string;
      subject: string;
    };
    expect(mailArgs.from).toBe('"OmniStore" <noreply@shop.vn>');
    expect(mailArgs.subject).toContain('OmniStore');
  });
});
