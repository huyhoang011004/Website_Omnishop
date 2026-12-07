import { useEffect, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resolveImageUrl } from '@/lib/utils';
import {
  type BannerFormInput,
  type BannerFormValues,
  bannerSchema,
} from '../banner.schema';
import type { Banner, BannerPosition } from '../banner.types';

interface BannerFormModalProps {
  isOpen: boolean;
  editingBanner: Banner | null;
  defaultPosition: BannerPosition;
  onClose: () => void;
  onCreate: (values: BannerFormValues) => Promise<unknown>;
  onUpdate: (id: string, values: BannerFormValues) => Promise<unknown>;
  onUploadImage: (file: File) => Promise<string>;
  isUploading: boolean;
  isPending: boolean;
}

export function BannerFormModal({
  isOpen,
  editingBanner,
  defaultPosition,
  onClose,
  onCreate,
  onUpdate,
  onUploadImage,
  isUploading,
  isPending,
}: BannerFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BannerFormInput, unknown, BannerFormValues>({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      title: '',
      imageUrl: '',
      link: '/',
      position: defaultPosition,
      isActive: true,
      order: 1,
    },
  });

  const imageUrl = watch('imageUrl') ?? '';

  useEffect(() => {
    if (!isOpen) return;
    reset({
      title: editingBanner?.title ?? '',
      imageUrl: editingBanner?.imageUrl ?? '',
      link: editingBanner?.link ?? '/',
      position: editingBanner?.position ?? defaultPosition,
      isActive: editingBanner?.isActive ?? true,
      order: editingBanner?.order ?? 1,
    });
  }, [isOpen, editingBanner, defaultPosition, reset]);

  if (!isOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await onUploadImage(file);
      setValue('imageUrl', url, { shouldValidate: true });
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    } finally {
      e.target.value = '';
    }
  };

  const onFormSubmit = async (values: BannerFormValues) => {
    try {
      if (editingBanner) {
        await onUpdate(editingBanner._id, values);
      } else {
        await onCreate(values);
      }
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-100 dark:border-slate-800">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-tight">
            {editingBanner ? 'Sửa Banner' : 'Thêm Banner Mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
            aria-label="Đóng"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tiêu đề (Alt text / Tên hiển thị) *
              </label>
              <input
                type="text"
                {...register('title')}
                className="w-full text-sm p-3 border rounded-xl outline-none focus:border-didongviet-red bg-slate-50 dark:bg-slate-950 dark:border-slate-800 focus:bg-white transition"
              />
              {errors.title && (
                <p className="text-xs text-red-600">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Link điều hướng (URL)
              </label>
              <input
                type="text"
                {...register('link')}
                className="w-full text-sm p-3 border rounded-xl outline-none focus:border-didongviet-red bg-slate-50 dark:bg-slate-950 dark:border-slate-800 focus:bg-white transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Vị trí hiển thị (Đã khóa)
              </label>
              <input
                type="text"
                disabled
                {...register('position')}
                className="w-full text-sm font-bold p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-not-allowed uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Thứ tự hiển thị (Từ 1 trở lên)
              </label>
              <input
                type="number"
                min={1}
                {...register('order')}
                className="w-full text-sm p-3 border rounded-xl outline-none focus:border-didongviet-red bg-slate-50 dark:bg-slate-950 dark:border-slate-800 focus:bg-white transition"
              />
              {errors.order && (
                <p className="text-xs text-red-600">{errors.order.message}</p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2 border-t pt-4 border-slate-100 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-3">
                Hình ảnh *
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-5">
                {imageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border w-40 h-24 shrink-0 bg-slate-100">
                    <img
                      src={resolveImageUrl(imageUrl)}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-40 h-24 rounded-xl border-2 border-dashed flex items-center justify-center text-slate-400 bg-slate-50 dark:bg-slate-950 shrink-0 text-xs">
                    Chưa có ảnh
                  </div>
                )}

                <div className="w-full">
                  <input
                    type="file"
                    id="upload-banner"
                    accept="image/*"
                    onChange={(e) => void handleFileChange(e)}
                    className="hidden"
                  />
                  <label
                    htmlFor="upload-banner"
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold py-3 px-6 rounded-xl cursor-pointer inline-flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition"
                  >
                    <ImageIcon size={16} />
                    {isUploading
                      ? 'Đang tải lên...'
                      : imageUrl
                        ? 'Thay đổi ảnh'
                        : 'Chọn ảnh từ máy'}
                  </label>
                  <p className="text-[10px] text-slate-500 mt-2">
                    Ảnh sẽ được lưu vào hệ thống qua API upload.
                  </p>
                  {errors.imageUrl && (
                    <p className="text-xs text-red-600 mt-1">{errors.imageUrl.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <input
                type="checkbox"
                id="banner-isActive"
                {...register('isActive')}
                className="h-5 w-5 rounded border-slate-300 text-didongviet-red focus:ring-didongviet-red cursor-pointer"
              />
              <label
                htmlFor="banner-isActive"
                className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none"
              >
                Hiển thị ra ngoài trang chủ
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="rounded-xl font-bold py-5 px-6 cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isPending || isUploading}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl font-bold py-5 px-8 cursor-pointer"
            >
              {isPending
                ? 'Đang lưu...'
                : editingBanner
                  ? 'Cập nhật Banner'
                  : 'Lưu Banner'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
