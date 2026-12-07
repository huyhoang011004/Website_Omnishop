import type { Metadata } from 'next';
import { SignupForm } from '@/features/auth/components/signup/signup-form';
import { getPublicSettings } from '@/features/settings/services/settings.service';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    title: `Đăng ký tài khoản - ${settings.storeName}`,
    description: `Tạo tài khoản mới tại ${settings.storeName} để trải nghiệm mua sắm sản phẩm chính hãng.`,
  };
}

export default function SignupPage() {
  return (
    <div className='flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10'>
      <div className='w-full max-w-sm md:max-w-4xl'>
        <SignupForm />
      </div>
    </div>
  );
}
