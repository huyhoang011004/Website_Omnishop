import {
  CONTACT_INFO,
  CUSTOMER_SERVICES,
} from '@/constants';
import {
  DEFAULT_PUBLIC_SETTINGS,
  type PublicStoreSettings,
} from '@/features/settings/services/settings.service';
import type { Category } from '@/types/product';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';

interface FooterProps {
  settings?: PublicStoreSettings;
  categories?: Category[];
}

export default function Footer({
  settings = DEFAULT_PUBLIC_SETTINGS,
  categories = [],
}: FooterProps) {
  const email = settings.supportEmail || CONTACT_INFO.email;
  const hotline = settings.hotline || CONTACT_INFO.hotline;
  const topCategories = categories.filter((c) => !c.parentCategory).slice(0, 5);

  return (
    <footer className='bg-gray-50 border-t border-gray-200'>
      <div className='max-w-[1400px] mx-auto px-[30px] py-12'>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8'>
          <div>
            <h3 className='text-sm font-semibold uppercase tracking-widest text-gray-900 mb-4'>
              {settings.storeName}
            </h3>
            <p className='text-sm text-gray-600 leading-relaxed mb-4'>
              {settings.tagline || CONTACT_INFO.company}
            </p>
            <ul className='space-y-3 text-sm text-gray-600'>
              <li className='flex items-center gap-2'>
                <MapPin size={14} className='text-primary shrink-0' />
                <span>{CONTACT_INFO.address}</span>
              </li>
              <li className='flex items-center gap-2'>
                <Phone size={14} className='text-primary shrink-0' />
                <span className='font-semibold'>{hotline}</span>
              </li>
              <li className='flex items-center gap-2'>
                <Mail size={14} className='text-primary shrink-0' />
                <Link
                  href={`mailto:${email}`}
                  className='hover:text-primary'
                >
                  {email}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className='text-sm font-semibold uppercase tracking-widest text-gray-900 mb-4'>
              Danh mục sản phẩm
            </h3>
            <ul className='space-y-2 text-sm text-gray-600'>
              {topCategories.length > 0 ? (
                topCategories.map((cat) => (
                  <li key={cat._id}>
                    <Link
                      href={`/${cat.slug || cat._id}`}
                      className='hover:text-primary transition-colors block'
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    href='/search'
                    className='hover:text-primary transition-colors block'
                  >
                    Tất cả sản phẩm
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className='text-sm font-semibold uppercase tracking-widest text-gray-900 mb-4'>
              Hỗ trợ khách hàng
            </h3>
            <ul className='space-y-2 text-sm text-gray-600'>
              {CUSTOMER_SERVICES.map((service) => (
                <li key={service.label}>
                  <Link
                    href={service.link}
                    className='hover:text-primary transition-colors block'
                  >
                    {service.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className='text-sm font-semibold uppercase tracking-widest text-gray-900 mb-4'>
              Kết nối với chúng tôi
            </h3>
            <div className='flex items-center gap-3 mb-4 text-gray-600'>
              <Link
                href={CONTACT_INFO.social.facebook}
                className='hover:text-primary transition-colors'
                target='_blank'
                rel='noreferrer'
              >
                <div className='flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary transition-colors'>
                  <svg
                    viewBox='0 0 24 24'
                    width='16'
                    height='16'
                    fill='currentColor'
                    aria-hidden='true'
                  >
                    <path d='M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z' />
                  </svg>
                </div>
              </Link>
              <Link
                href={CONTACT_INFO.social.youtube}
                className='hover:text-primary transition-colors'
                target='_blank'
                rel='noreferrer'
              >
                <div className='flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary transition-colors'>
                  <svg
                    viewBox='0 0 24 24'
                    width='16'
                    height='16'
                    fill='currentColor'
                    aria-hidden='true'
                  >
                    <path d='M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' />
                  </svg>
                </div>
              </Link>
              <Link
                href={CONTACT_INFO.social.tiktok}
                className='hover:text-primary transition-colors'
                target='_blank'
                rel='noreferrer'
              >
                <div className='flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary transition-colors'>
                  <svg
                    viewBox='0 0 24 24'
                    width='16'
                    height='16'
                    fill='currentColor'
                    aria-hidden='true'
                  >
                    <path d='M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3z' />
                  </svg>
                </div>
              </Link>
            </div>
            <p className='text-sm text-gray-600 leading-relaxed'>
              Mua sắm dễ dàng, giao hàng nhanh chóng và hỗ trợ tận tâm. Nâng cao
              trải nghiệm với chính sách bảo hành rõ ràng.
            </p>
          </div>
        </div>

        <div className='mt-10 border-t border-gray-200 pt-6 text-center text-xs text-gray-500'>
          <p>
            © {new Date().getFullYear()} Bản quyền thuộc về {settings.storeName}.
          </p>
        </div>
      </div>
    </footer>
  );
}
