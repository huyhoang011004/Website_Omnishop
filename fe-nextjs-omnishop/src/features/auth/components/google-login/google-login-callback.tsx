'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { googleLoginAction } from './actions';
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

export function GoogleLoginCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasCalled = useRef(false);

  const idToken =
    searchParams.get('token') ||
    searchParams.get('credential') ||
    searchParams.get('code');

  const [loading, setLoading] = useState(Boolean(idToken));
  const [error, setError] = useState<string | null>(
    idToken ? null : 'Không tìm thấy thông tin xác thực Google.',
  );
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!idToken || hasCalled.current) return;

    hasCalled.current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const performLogin = async () => {
      try {
        const result = await googleLoginAction(idToken);
        if (result.success) {
          setSuccess(true);
          setLoading(false);
          timer = setTimeout(() => {
            router.push('/');
            router.refresh();
          }, 1500);
        } else {
          setError(result.error);
          setLoading(false);
        }
      } catch (err) {
        console.error('Perform Google Login error:', err);
        setError('Lỗi kết nối hệ thống trong quá trình đăng nhập.');
        setLoading(false);
      }
    };

    performLogin();

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [idToken, router]);

  return (
    <Card className='overflow-hidden border border-border shadow-lg'>
      <CardContent className='p-8 flex flex-col items-center justify-center min-h-[300px] text-center gap-4'>
        {loading && (
          <>
            <div className='h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent' />
            <h2 className='text-xl font-bold text-slate-800 dark:text-slate-200'>
              Đang đăng nhập bằng Google
            </h2>
            <p className='text-sm text-muted-foreground font-medium'>
              Hệ thống đang xác thực tài khoản Google của bạn, vui lòng đợi trong giây lát...
            </p>
          </>
        )}

        {error && (
          <>
            <div className='p-3 bg-red-100 dark:bg-red-950/30 text-red-600 rounded-full'>
              <AlertCircle size={36} />
            </div>
            <h2 className='text-xl font-bold text-slate-850 dark:text-slate-250'>
              Đăng nhập thất bại
            </h2>
            <p className='text-sm text-destructive max-w-md font-medium px-4'>
              {error}
            </p>
            <Link
              href='/login'
              className='inline-flex items-center gap-1.5 text-sm underline underline-offset-4 hover:text-primary transition-all mt-2 font-semibold'
            >
              <ArrowLeft size={14} />
              <span>Quay lại trang Đăng nhập</span>
            </Link>
          </>
        )}

        {success && (
          <>
            <div className='p-3 bg-green-100 dark:bg-green-950/30 text-green-600 rounded-full animate-bounce'>
              <CheckCircle2 size={36} />
            </div>
            <h2 className='text-xl font-bold text-slate-850 dark:text-slate-250'>
              Đăng nhập thành công!
            </h2>
            <p className='text-sm text-green-600 font-semibold'>
              Đang đưa bạn trở lại Trang chủ OmniShop...
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
