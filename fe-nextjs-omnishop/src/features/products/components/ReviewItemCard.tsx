'use client';

import { Star, ThumbsUp } from 'lucide-react';

export interface ProductReviewItem {
  _id: string;
  author?: string;
  user?: {
    _id: string;
    name: string;
    avatar?: string;
  };
  avatar?: string;
  rating: number;
  title: string;
  content: string;
  createdAt: string;
  helpful: number;
  verified?: boolean;
  images?: string[];
  video?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function getMediaUrl(path: string | undefined): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http')) return path;
  return `${API_URL}${path}`;
}

interface ReviewItemCardProps {
  review: ProductReviewItem;
  isExpanded: boolean;
  isHelpful: boolean;
  onToggleExpand: (id: string) => void;
  onToggleHelpful: (id: string) => void;
}

export default function ReviewItemCard({
  review,
  isExpanded,
  isHelpful,
  onToggleExpand,
  onToggleHelpful,
}: ReviewItemCardProps) {
  return (
    <div className='border border-slate-100 rounded-lg p-4 hover:shadow-sm transition-shadow'>
      <div className='flex items-start gap-3 mb-3'>
        <div className='w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg shrink-0 overflow-hidden border border-slate-100'>
          {review.user?.avatar ? (
            <img
              src={getMediaUrl(review.user.avatar)}
              alt={review.user.name}
              className='h-full w-full object-cover'
            />
          ) : review.avatar ? (
            <span className='text-xs font-bold text-slate-500'>{review.avatar}</span>
          ) : (
            <span className='text-lg'>👤</span>
          )}
        </div>
        <div className='flex-1 min-w-0'>
          <div className='flex items-center gap-2 mb-1'>
            <span className='text-xs font-bold text-slate-800'>
              {review.user?.name || review.author || 'Khách hàng'}
            </span>
            {review.verified && (
              <span className='text-[9px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded font-bold'>
                ✓ Đã mua
              </span>
            )}
          </div>
          <div className='flex items-center gap-2'>
            <div className='flex gap-0.5'>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  className={i < review.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-200'}
                />
              ))}
            </div>
            <span className='text-[10px] text-slate-500'>
              {new Date(review.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>
        </div>
      </div>

      <h4 className='text-xs font-bold text-slate-800 mb-1'>{review.title}</h4>

      <p className={`text-xs text-slate-600 leading-relaxed mb-3 ${isExpanded ? '' : 'line-clamp-2'}`}>
        {review.content}
      </p>

      {((review.images && review.images.length > 0) || review.video) && (
        <div className='flex flex-wrap gap-2 mb-3'>
          {review.video && (
            <div className='relative h-16 w-24 rounded-lg overflow-hidden border border-slate-100 bg-black'>
              <video src={getMediaUrl(review.video)} controls className='h-full w-full object-cover' />
            </div>
          )}
          {review.images?.map((img, i) => (
            <div key={i} className='relative h-16 w-16 rounded-lg overflow-hidden border border-slate-100 bg-slate-50'>
              <img
                src={getMediaUrl(img)}
                alt={`Đánh giá ảnh ${i + 1}`}
                className='h-full w-full object-cover cursor-zoom-in'
                onClick={() => window.open(getMediaUrl(img), '_blank')}
              />
            </div>
          ))}
        </div>
      )}

      {review.content.length > 150 && (
        <button
          onClick={() => onToggleExpand(review._id)}
          className='text-[10px] text-primary font-bold mb-3 hover:underline'
        >
          {isExpanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}

      <div className='flex items-center gap-2'>
        <button
          onClick={() => onToggleHelpful(review._id)}
          className={`text-[10px] font-semibold flex items-center gap-1 px-2 py-1 rounded transition-colors ${
            isHelpful ? 'bg-red-100 text-primary' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <ThumbsUp size={11} />
          Hữu ích ({review.helpful})
        </button>
      </div>
    </div>
  );
}
