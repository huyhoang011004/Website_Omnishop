import type { Metadata } from 'next';
import Link from 'next/link';
import { Phone, Mail, MapPin, ChevronRight, HeadphonesIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CONTACT_INFO } from '@/constants';
import ContactFormClient from '@/features/contact/components/ContactFormClient';
import { getPublicSettings } from '@/features/settings/services/settings.service';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const hotline = settings.hotline || CONTACT_INFO.hotline;
  return {
    title: `Liên hệ hệ thống | ${settings.storeName}`,
    description: `Liên hệ tổng đài ${hotline}, email ${settings.supportEmail || CONTACT_INFO.email} hoặc gửi yêu cầu hỗ trợ trực tuyến tới ${settings.storeName}.`,
  };
}

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const hotline = settings.hotline || CONTACT_INFO.hotline;
  const supportEmail = settings.supportEmail || CONTACT_INFO.email;
  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-12'>
      <nav className='bg-white border-b border-slate-100 py-2.5'>
        <div className='max-w-6xl mx-auto px-4 flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>Liên hệ hệ thống</span>
        </div>
      </nav>

      <section className='bg-slate-900 py-6 relative overflow-hidden'>
        <div className='absolute top-0 right-0 w-48 h-48 bg-red-600/20 rounded-full blur-3xl pointer-events-none' />
        <div className='max-w-6xl mx-auto px-4 relative z-10 text-center'>
          <h1 className='text-xl sm:text-2xl font-black tracking-tight text-white uppercase mb-1.5'>
            Liên hệ {settings.storeName}
          </h1>
          <p className='text-[11px] text-slate-400 font-medium max-w-lg mx-auto'>
            Chúng tôi luôn sẵn sàng lắng nghe và giải đáp mọi thắc mắc của bạn. Hãy liên hệ với {settings.storeName} qua các kênh dưới đây!
          </p>
        </div>
      </section>

      <div className='max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8'>
        <div className='lg:col-span-5 space-y-4'>
          <div className='bg-white rounded-2xl border border-slate-100 shadow-xs p-6'>
            <h2 className='text-sm font-black text-slate-800 uppercase mb-5 flex items-center gap-2'>
              <HeadphonesIcon size={18} className='text-primary' />
              Thông tin liên hệ
            </h2>

            <div className='space-y-6'>
              <div className='flex gap-4'>
                <div className='h-10 w-10 rounded-full bg-red-50 text-primary flex items-center justify-center flex-shrink-0'>
                  <Phone size={18} />
                </div>
                <div>
                  <h3 className='text-xs font-bold text-slate-800'>Tổng đài hỗ trợ</h3>
                  <p className='text-lg font-black text-primary mt-1'>{hotline}</p>
                  <p className='text-[10px] text-slate-500 mt-1'>Tư vấn bán hàng: 08:00 - 21:30</p>
                  <p className='text-[10px] text-slate-500'>Bảo hành/Kỹ thuật: 08:30 - 21:00</p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0'>
                  <Mail size={18} />
                </div>
                <div>
                  <h3 className='text-xs font-bold text-slate-800'>Email hỗ trợ</h3>
                  <a
                    href={`mailto:${supportEmail}`}
                    className='text-sm font-black text-blue-600 hover:underline mt-1 block'
                  >
                    {supportEmail}
                  </a>
                  <p className='text-[10px] text-slate-500 mt-1'>Chúng tôi sẽ phản hồi trong 24h làm việc</p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0'>
                  <MapPin size={18} />
                </div>
                <div>
                  <h3 className='text-xs font-bold text-slate-800'>Khu vực hoạt động</h3>
                  <p className='text-[11px] font-semibold text-slate-600 mt-1 leading-relaxed'>
                    {CONTACT_INFO.address} — Hỗ trợ giao hàng toàn quốc
                  </p>
                  <Button asChild variant='link' className='px-0 h-auto text-[10px] text-primary font-bold mt-1'>
                    <Link href='/'>Quay lại trang chủ mua sắm &rarr;</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className='lg:col-span-7'>
          <ContactFormClient />
        </div>
      </div>
    </div>
  );
}
