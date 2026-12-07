import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import {
  getPublicSettings,
  sanitizeCssColor,
} from '@/features/settings/services/settings.service';

// Cấu hình Font chữ
const inter = Inter({
  subsets: ['vietnamese'],
  variable: '--font-inter',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const title = settings.seoTitle || settings.storeName;
  const description = settings.seoDescription || settings.tagline;

  return {
    title,
    description,
    icons: {
      icon: settings.faviconUrl || '/favicon.ico',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getPublicSettings();
  const primaryColor = sanitizeCssColor(settings.primaryColor);

  return (
    <html
      lang='vi'
      className={`${inter.variable}`}
      style={{ '--primary': primaryColor } as CSSProperties}
    >
      <body className='antialiased bg-white text-gray-900 min-h-screen flex flex-col'>
        {children}
      </body>
    </html>
  );
}
