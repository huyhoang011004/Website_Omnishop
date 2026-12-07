import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Newspaper, ChevronRight, Clock, User, Eye, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getBlogs } from '@/features/blogs/services/blog.service';

export const metadata: Metadata = {
  title: 'Tin tức công nghệ 24h | OmniShop',
  description:
    'Cập nhật liên tục tin tức công nghệ mới nhất, đánh giá sản phẩm chuyên sâu và khuyến mãi hấp dẫn từ OmniShop.',
};

async function BlogsListContent() {
  const blogs = await getBlogs();

  if (blogs.length === 0) {
    return (
      <div className='bg-white rounded-2xl border border-slate-100 p-12 text-center'>
        <Newspaper size={40} className='mx-auto text-slate-300 mb-3' />
        <h2 className='text-sm font-black text-slate-800 uppercase'>Chưa có bài viết nào</h2>
        <p className='text-xs text-slate-500 mt-2'>Hãy quay lại sau để cập nhật tin tức mới nhất nhé!</p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
      {blogs.map((blog) => {
        const authorName =
          typeof blog.author === 'object' && blog.author !== null ? blog.author.name : 'Admin';

        return (
          <div
            key={blog._id}
            className='bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-lg transition-all duration-300 group flex flex-col'
          >
            <Link href={`/blogs/${blog.slug}`} className='relative aspect-[16/9] overflow-hidden block bg-slate-100'>
              <img
                src={blog.featuredImage || '/placeholder-product.png'}
                alt={blog.title}
                className='w-full h-full object-cover transition-transform duration-500 group-hover:scale-105'
              />
              <div className='absolute top-3 left-3 px-2.5 py-1 bg-primary text-white text-[9px] font-black uppercase rounded shadow-sm'>
                {blog.category}
              </div>
            </Link>

            <div className='p-5 flex-1 flex flex-col'>
              <div className='flex items-center gap-3 text-[10px] text-slate-400 font-semibold mb-3'>
                <div className='flex items-center gap-1'>
                  <Clock size={12} />{' '}
                  {blog.createdAt ? new Date(blog.createdAt).toLocaleDateString('vi-VN') : ''}
                </div>
                <div className='flex items-center gap-1'>
                  <User size={12} /> {authorName}
                </div>
                <div className='flex items-center gap-1'>
                  <Eye size={12} /> {blog.views ?? 0} lượt xem
                </div>
              </div>

              <Link href={`/blogs/${blog.slug}`} className='block group-hover:text-primary transition-colors'>
                <h3 className='text-sm font-black text-slate-800 leading-snug mb-2 line-clamp-2'>
                  {blog.title}
                </h3>
              </Link>

              <p className='text-[11px] text-slate-500 leading-relaxed line-clamp-3 mb-4 flex-1'>
                {blog.summary}
              </p>

              <Button
                asChild
                variant='ghost'
                className='w-full justify-between px-0 h-auto font-bold text-xs text-primary hover:text-brand-primary-dark hover:bg-transparent'
              >
                <Link href={`/blogs/${blog.slug}`}>
                  <span>Xem chi tiết</span>
                  <ArrowRight size={14} className='transition-transform group-hover:translate-x-1' />
                </Link>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function NewsPage() {
  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-12'>
      <nav className='bg-white border-b border-slate-100 py-2.5'>
        <div className='max-w-6xl mx-auto px-4 flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>Tin tức 24h</span>
        </div>
      </nav>

      <section className='bg-white py-8 border-b border-slate-100 mb-8'>
        <div className='max-w-6xl mx-auto px-4'>
          <div className='flex items-center gap-3 mb-2'>
            <div className='h-10 w-10 rounded-xl bg-red-50 text-primary flex items-center justify-center'>
              <Newspaper size={20} />
            </div>
            <h1 className='text-xl sm:text-2xl font-black tracking-tight text-slate-800 uppercase'>
              TIN TỨC CÔNG NGHỆ 24H
            </h1>
          </div>
          <p className='text-xs text-slate-500 font-medium max-w-2xl'>
            Cập nhật liên tục những thông tin công nghệ mới nhất, đánh giá sản phẩm chuyên sâu và các chương trình khuyến mãi hấp dẫn từ OmniShop.
          </p>
        </div>
      </section>

      <div className='max-w-6xl mx-auto px-4'>
        <Suspense
          fallback={
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse'>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className='h-72 bg-white rounded-2xl border border-slate-100' />
              ))}
            </div>
          }
        >
          <BlogsListContent />
        </Suspense>
      </div>
    </div>
  );
}
