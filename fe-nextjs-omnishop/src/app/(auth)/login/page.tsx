import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth/components/login/login-form';
import { getPublicSettings } from '@/features/settings/services/settings.service';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    title: `Đăng nhập tài khoản - ${settings.storeName}`,
    description: `Đăng nhập vào tài khoản ${settings.storeName} để trải nghiệm mua sắm sản phẩm chính hãng.`,
  };
}

export default function LoginPage() {
  return (
    <div className='flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10'>
      <div className='w-full max-w-sm md:max-w-4xl'>
        <LoginForm />
      </div>
    </div>
  );
}
