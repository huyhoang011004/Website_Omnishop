import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Clock, User, Eye, Tag, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getBlogBySlug, getRelatedBlogs } from '@/features/blogs/services/blog.service';

interface NewsDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: NewsDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    return {
      title: 'Tin tức công nghệ | OmniShop',
      description: 'Cập nhật tin tức công nghệ mới nhất tại OmniShop.',
    };
  }

  return {
    title: blog.metaTitle || `${blog.title} | OmniShop`,
    description: blog.metaDescription || blog.summary,
    openGraph: blog.featuredImage ? { images: [{ url: blog.featuredImage }] } : undefined,
  };
}

async function NewsDetailContent({ slug }: { slug: string }) {
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    return (
      <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center'>
        <h2 className='text-sm font-black text-slate-800 uppercase mb-2'>Bài viết không tồn tại</h2>
        <p className='text-[11px] text-gray-500 mb-4'>
          Bài viết bạn đang tìm kiếm có thể đã bị xóa hoặc URL không chính xác.
        </p>
        <Button asChild className='bg-primary text-white text-xs font-bold rounded-xl h-9'>
          <Link href='/blogs'>
            <ArrowLeft size={14} className='mr-1.5' /> Về trang Tin Tức
          </Link>
        </Button>
      </div>
    );
  }

  const relatedBlogs =
    blog.category && blog._id ? await getRelatedBlogs(blog.category, blog._id) : [];

  const authorName =
    typeof blog.author === 'object' && blog.author !== null ? blog.author.name : 'OmniShop';

  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-12'>
      <nav className='bg-white border-b border-slate-100 py-2.5'>
        <div className='max-w-3xl mx-auto px-4 flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <Link href='/blogs' className='hover:text-primary transition-colors'>
            Tin tức
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold truncate max-w-[200px]'>{blog.title}</span>
        </div>
      </nav>

      <main className='max-w-3xl mx-auto px-4 py-8 bg-white my-6 rounded-2xl border border-slate-100 shadow-xs'>
        <header className='mb-6'>
          <div className='inline-block px-2.5 py-1 bg-red-50 text-primary text-[10px] font-black uppercase rounded shadow-xs mb-4'>
            {blog.category}
          </div>
          <h1 className='text-xl sm:text-2xl font-black text-slate-800 leading-tight mb-4'>
            {blog.title}
          </h1>

          <div className='flex flex-wrap items-center gap-4 text-[11px] text-slate-500 font-semibold pb-4 border-b border-slate-100'>
            <div className='flex items-center gap-1.5'>
              <Clock size={14} className='text-slate-400' />{' '}
              {blog.createdAt ? new Date(blog.createdAt).toLocaleDateString('vi-VN') : ''}
            </div>
            <div className='flex items-center gap-1.5'>
              <User size={14} className='text-slate-400' /> {authorName}
            </div>
            <div className='flex items-center gap-1.5'>
              <Eye size={14} className='text-slate-400' /> {blog.views ?? 0} lượt xem
            </div>
          </div>
        </header>

        <div className='bg-slate-50 p-4 rounded-xl border-l-4 border-primary text-xs font-semibold text-slate-700 leading-relaxed mb-8'>
          {blog.summary}
        </div>

        <article
          className='prose prose-sm sm:prose-base prose-slate max-w-none mb-10 prose-img:rounded-xl prose-img:w-full prose-img:object-cover prose-headings:font-black prose-a:text-primary [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-xl [&_video]:w-full [&_video]:rounded-xl'
          dangerouslySetInnerHTML={{ __html: blog.content }}
        />

        {blog.tags && blog.tags.length > 0 && (
          <div className='flex items-center gap-2 pt-6 border-t border-slate-100'>
            <Tag size={16} className='text-slate-400' />
            <div className='flex flex-wrap gap-2'>
              {blog.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className='px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg hover:bg-slate-200 transition-colors cursor-pointer'
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </main>

      {relatedBlogs.length > 0 && (
        <section className='max-w-3xl mx-auto px-4 mt-8'>
          <h3 className='text-lg font-black text-slate-800 uppercase mb-4 border-l-4 border-primary pl-3'>
            Bài viết liên quan
          </h3>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            {relatedBlogs.map((related) => (
              <Link
                key={related._id}
                href={`/blogs/${related.slug}`}
                className='bg-white rounded-xl border border-slate-100 overflow-hidden hover:shadow-md transition-shadow group flex items-start gap-3 p-3'
              >
                <div className='w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-slate-100'>
                  <img
                    src={related.featuredImage || '/placeholder-product.png'}
                    alt={related.title}
                    className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
                  />
                </div>
                <div className='flex-1 py-1'>
                  <h4 className='text-xs font-bold text-slate-800 line-clamp-2 group-hover:text-primary transition-colors mb-1.5 leading-snug'>
                    {related.title}
                  </h4>
                  <div className='text-[10px] text-slate-400 font-semibold flex items-center gap-1.5'>
                    <Clock size={10} />{' '}
                    {related.createdAt ? new Date(related.createdAt).toLocaleDateString('vi-VN') : ''}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default async function NewsDetailPage({ params }: NewsDetailPageProps) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <p className='mt-3 text-xs font-medium text-slate-500'>Đang tải nội dung...</p>
        </div>
      }
    >
      <NewsDetailContent slug={slug} />
    </Suspense>
  );
}
