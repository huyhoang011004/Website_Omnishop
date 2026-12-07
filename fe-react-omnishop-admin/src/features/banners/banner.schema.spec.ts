import { describe, expect, it } from 'vitest';
import { bannerSchema } from './banner.schema';

describe('bannerSchema (BE-FE contract)', () => {
  it('accepts valid banner with non-empty imageUrl across all positions', () => {
    const parsed = bannerSchema.safeParse({
      title: 'Apple Partner',
      imageUrl: '/uploads/banners/apple.png',
      link: '/apple',
      position: 'partner_logos',
      isActive: true,
      order: 1,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects empty imageUrl even for partner_logos to match CreateBannerDto', () => {
    const parsed = bannerSchema.safeParse({
      title: 'Apple Partner',
      imageUrl: '   ',
      link: '/',
      position: 'partner_logos',
      isActive: true,
      order: 1,
    });
    expect(parsed.success).toBe(false);
  });
});
