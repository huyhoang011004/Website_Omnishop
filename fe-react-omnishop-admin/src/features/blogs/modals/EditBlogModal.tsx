import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { BlogFormFieldsComponent } from '../components/BlogFormFieldsComponent';
import {
  blogFormSchema,
  toBlogMutationPayload,
  type BlogFormValues,
} from '../blogs.schema';
import type { Blog, BlogMutationPayload } from '../blogs.types';

interface EditBlogModalProps {
  isOpen: boolean;
  selectedBlog: Blog | null;
  onClose: () => void;
  onSubmit: (id: string, payload: BlogMutationPayload) => void;
  editBlogPending: boolean;
}

export function EditBlogModal({
  isOpen,
  selectedBlog,
  onClose,
  onSubmit,
  editBlogPending,
}: EditBlogModalProps) {
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BlogFormValues>({
    resolver: zodResolver(blogFormSchema),
  });

  useEffect(() => {
    if (isOpen && selectedBlog) {
      reset({
        title: selectedBlog.title,
        category: selectedBlog.category,
        summary: selectedBlog.summary,
        featuredImage: selectedBlog.featuredImage || '',
        content: selectedBlog.content,
        tags: selectedBlog.tags ? selectedBlog.tags.join(', ') : '',
        status: selectedBlog.status,
        metaTitle: selectedBlog.metaTitle || '',
        metaDescription: selectedBlog.metaDescription || '',
      });
    }
  }, [isOpen, selectedBlog, reset]);

  if (!isOpen || !selectedBlog) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base truncate max-w-[80%]">
            Sửa bài viết: {selectedBlog.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) =>
            onSubmit(selectedBlog._id, toBlogMutationPayload(values)),
          )}
          className="p-6 space-y-4 overflow-y-auto flex-1 text-sm"
        >
          <BlogFormFieldsComponent
            register={register}
            errors={errors}
            getValues={getValues}
            setValue={setValue}
          />

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold"
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={editBlogPending}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
            >
              {editBlogPending ? 'Đang lưu...' : 'Lưu bài viết'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
