'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { Banner } from '@/types/common';

// 1. BANNER NGANG DÀI
export function HorizontalBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(() => {
    async function load() {
      const { fetchShopBanners } = await import('@/features/home/actions/shop-actions');
      const res = await fetchShopBanners('horizontal');
      if (res?.data?.length > 0) {
        setBanner(res.data[0]);
      }
    }
    load();
  }, []);

  return (
    <div className='w-full rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow relative h-[90px] sm:h-[120px]'>
      <Link href={banner?.link || '#'}>
        <div
          className='w-full h-full bg-cover bg-center'
          style={{
            backgroundImage: banner?.imageUrl ? `url('${banner.imageUrl}')` : `linear-gradient(to right, rgba(0,0,0,0.5), rgba(0,0,0,0.1)), url('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80')`,
          }}
        />
        {!banner?.imageUrl && (
          <div className='absolute inset-0 flex flex-col justify-center px-6 sm:px-10 text-white space-y-1'>
            <span className='text-[8px] sm:text-[9px] font-black text-yellow-300 uppercase tracking-widest block'>
              KHUYẾN MÃI LỚN
            </span>
            <h3 className='text-xs sm:text-base font-extrabold tracking-tight leading-snug'>
              ƯU ĐÃI MUA SẮM ĐẶC QUYỀN - CHÍNH HÃNG 100%
            </h3>
            <p className='text-[8px] sm:text-[10px] text-slate-200 font-medium hidden sm:block'>
              Giao hàng nhanh toàn quốc, ưu đãi thành viên và nhiều mã giảm giá hấp dẫn.
            </p>
          </div>
        )}
      </Link>
    </div>
  );
}

// 2. LƯỚI 4 BANNER ĐỨNG ĐẶC QUYỀN
export function GridBanners() {
  const [apiBanners, setApiBanners] = useState<Banner[]>([]);

  useEffect(() => {
    async function load() {
      const { fetchShopBanners } = await import('@/features/home/actions/shop-actions');
      const res = await fetchShopBanners('grid');
      if (res?.data?.length > 0) {
        setApiBanners(res.data);
      }
    }
    load();
  }, []);

  const fallbackBanners = [
    {
      id: 1,
      image:
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
      title: 'Sản phẩm Chính hãng',
      tagline: 'Cam kết 100% chất lượng',
      color: 'from-orange-500/20 to-red-600/20',
      textColor: 'text-orange-500',
      link: '#',
    },
    {
      id: 2,
      image:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80',
      title: 'Đặc Quyền Thành Viên',
      tagline: 'Ưu đãi riêng khi đăng nhập',
      color: 'from-purple-500/20 to-indigo-600/20',
      textColor: 'text-purple-600',
      link: '#',
    },
    {
      id: 3,
      image:
        'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=600&q=80',
      title: 'Trả Góp 0% Lãi Suất',
      tagline: 'Kỳ hạn đến 12 tháng',
      color: 'from-blue-500/20 to-cyan-600/20',
      textColor: 'text-blue-600',
      link: '#',
    },
    {
      id: 4,
      image:
        'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80',
      title: 'Giao Nhanh Siêu Tốc',
      tagline: 'Miễn phí giao hàng 1H',
      color: 'from-emerald-500/20 to-teal-600/20',
      textColor: 'text-emerald-600',
      link: '#',
    },
  ];

  const displayBanners = apiBanners.length > 0 ? apiBanners.map((b, i) => ({
    id: b._id,
    image: b.imageUrl,
    title: 'Đặc Quyền',
    tagline: b.title,
    textColor: 'text-white',
    link: b.link || '#'
  })) : fallbackBanners;

  return (
    <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
      {displayBanners.map((b) => (
        <Link
          key={b.id}
          href={b.link || '#'}
          className='h-[160px] sm:h-[200px] rounded-2xl overflow-hidden relative border border-slate-100 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow group'
        >
          <div
            className='absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105'
            style={{
              backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.7) 40%, rgba(0,0,0,0.15)), url(${b.image})`,
            }}
          />
          <div className='absolute inset-0 bg-gradient-to-tr opacity-40 mix-blend-overlay' />

          <div className='absolute bottom-4 left-4 right-4 text-white space-y-1 relative z-10'>
            <span
              className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-white w-fit block mb-1.5 ${b.textColor}`}
            >
              {b.title}
            </span>
            <h4 className='text-xs sm:text-sm font-black leading-tight drop-shadow-sm'>
              {b.tagline}
            </h4>
          </div>
        </Link>
      ))}
    </div>
  );
}

interface PartnerItem {
  name: string;
  imageUrl?: string;
  link?: string;
  colorClass: string;
}

// 3. LOGO ĐỐI TÁC THƯƠNG HIỆU LIÊN KẾT
export function PartnerLogos() {
  const [partners, setPartners] = useState<PartnerItem[]>([]);

  useEffect(() => {
    async function load() {
      const { fetchShopBanners } = await import('@/features/home/actions/shop-actions');
      const res = await fetchShopBanners('partner_logos');
      if (res?.data?.length > 0) {
        setPartners(res.data.map((b: Banner) => ({
          name: b.title || '',
          imageUrl: b.imageUrl,
          link: b.link,
          colorClass: 'bg-white border-slate-100 hover:shadow-sm'
        })));
      }
    }
    load();
  }, []);

  if (partners.length === 0) return null;

  return (
    <div className='bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-xs'>
      <span className='text-[9px] font-black text-slate-400 uppercase tracking-widest text-center block mb-4'>
        Đối tác thương hiệu chiến lược
      </span>
      <div className='flex flex-wrap items-center justify-center gap-3 md:gap-4'>
        {partners.map((partner, idx) => (
          <a
            key={idx}
            href={partner.link || '#'}
            className={`flex items-center justify-center min-w-[80px] h-10 px-3 py-1.5 rounded-xl border transition-all hover:-translate-y-0.5 hover:shadow-sm cursor-pointer ${partner.colorClass} overflow-hidden`}
          >
            {partner.imageUrl ? (
              <img src={partner.imageUrl} alt={partner.name} className="max-h-full max-w-full object-contain" />
            ) : (
              <span className='text-[10px] sm:text-xs font-black uppercase tracking-tight'>
                {partner.name}
              </span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
