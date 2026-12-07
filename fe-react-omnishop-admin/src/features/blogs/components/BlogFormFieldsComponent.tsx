import { useRef } from 'react';
import type {
  FieldErrors,
  UseFormGetValues,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';
import { Input } from '@/components/ui/input';
import {
  BLOG_CATEGORIES,
  BLOG_STATUSES,
  type BlogFormValues,
} from '../blogs.schema';
import { BlogMediaToolbar } from './BlogMediaToolbar';

interface BlogFormFieldsProps {
  register: UseFormRegister<BlogFormValues>;
  errors: FieldErrors<BlogFormValues>;
  getValues: UseFormGetValues<BlogFormValues>;
  setValue: UseFormSetValue<BlogFormValues>;
}

export function BlogFormFieldsComponent({
  register,
  errors,
  getValues,
  setValue,
}: BlogFormFieldsProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const contentField = register('content');

  const insertAtCursor = (snippet: string) => {
    const textarea = textareaRef.current;
    const current = getValues('content') || '';
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;
    const nextValue =
      current.substring(0, start) + snippet + current.substring(end);

    setValue('content', nextValue, { shouldValidate: true, shouldDirty: true });

    requestAnimationFrame(() => {
      if (!textarea) return;
      textarea.focus();
      const pos = start + snippet.length;
      textarea.setSelectionRange(pos, pos);
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Tiêu đề bài viết
          </label>
          <Input
            placeholder="Ví dụ: Đánh giá iPhone 16 Pro Max..."
            className="py-5 rounded-xl border-slate-200 text-sm"
            {...register('title')}
          />
          {errors.title && (
            <p className="text-xs text-red-500">{errors.title.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Chuyên mục tin
          </label>
          <select
            className="w-full py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm outline-none font-semibold text-slate-700 dark:text-slate-200"
            {...register('category')}
          >
            {BLOG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-xs text-red-500">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Mô tả ngắn (Summary - Tối đa 300 ký tự)
        </label>
        <Input
          maxLength={300}
          placeholder="Mô tả tóm tắt nội dung bài viết hiển thị ở trang tin..."
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('summary')}
        />
        {errors.summary && (
          <p className="text-xs text-red-500">{errors.summary.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Ảnh đại diện bài viết (Featured Image URL)
        </label>
        <Input
          placeholder="Ví dụ: /uploads/blogs/iphone16.jpg hoặc url ngoài..."
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('featuredImage')}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Nội dung bài viết (Định dạng HTML hoặc Text)
          </label>
          <BlogMediaToolbar onInsertSnippet={insertAtCursor} />
        </div>
        <textarea
          {...contentField}
          ref={(el) => {
            contentField.ref(el);
            textareaRef.current = el;
          }}
          placeholder="Nhập nội dung đầy đủ của bài viết..."
          rows={8}
          className="w-full p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm focus:border-didongviet-red outline-none"
        />
        {errors.content && (
          <p className="text-xs text-red-500">{errors.content.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Tags (Ngăn cách bằng dấu phẩy)
          </label>
          <Input
            placeholder="iphone16, apple, review"
            className="py-5 rounded-xl border-slate-200 text-sm"
            {...register('tags')}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Trạng thái xuất bản
          </label>
          <select
            className="w-full py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm outline-none font-semibold text-slate-700 dark:text-slate-200"
            {...register('status')}
          >
            {BLOG_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status === 'Lưu nháp'
                  ? 'Lưu nháp (Draft)'
                  : 'Đã xuất bản (Publish)'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-950/20 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
          Cấu hình SEO Meta nâng cao (Tùy chọn)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 block uppercase">
              Meta Title
            </span>
            <Input
              placeholder="Đánh giá chi tiết iPhone 16..."
              className="py-3 h-9 rounded-lg border-slate-200 text-xs"
              {...register('metaTitle')}
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 block uppercase">
              Meta Description
            </span>
            <Input
              placeholder="iPhone 16 Pro Max có thực sự đáng tiền..."
              className="py-3 h-9 rounded-lg border-slate-200 text-xs"
              {...register('metaDescription')}
            />
          </div>
        </div>
      </div>
    </>
  );
}
