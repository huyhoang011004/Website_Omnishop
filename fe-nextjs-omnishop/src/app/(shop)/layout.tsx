// app/(shop)/layout.tsx
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import ChatbotWidget from '@/components/chatbot/ChatbotWidget';
import { getPublicSettings } from '@/features/settings/services/settings.service';
import { serverFetchJson } from '@/lib/server-fetch';
import type { Category } from '@/types/product';

export default async function ShopLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, categoriesRes] = await Promise.all([
    getPublicSettings(),
    serverFetchJson<{ success?: boolean; data?: Category[] }>('/categories', {
      revalidate: 300,
      tags: ['categories'],
    }),
  ]);

  const categories = categoriesRes?.data ?? [];

  return (
    <>
      <Header settings={settings} />
      <main className='flex-1 overflow-x-hidden pt-[100px] md:pt-[110px]'>
        {children}
      </main>
      <Footer settings={settings} categories={categories} />
      {settings.enableChatbot ? <ChatbotWidget /> : null}
    </>
  );
}
