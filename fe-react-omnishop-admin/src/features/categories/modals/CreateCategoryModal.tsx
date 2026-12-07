import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Category } from '@/types';
import { categoryFormSchema, type CategoryFormValues } from '../categories.schema';
import type { CategoryPayload } from '../categories.types';
import { CategoryFormFields } from './CategoryFormFields';

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CategoryPayload) => Promise<unknown>;
  pending: boolean;
  categoriesData: Category[];
}

export function CreateCategoryModal({
  isOpen,
  onClose,
  onSubmit,
  pending,
  categoriesData,
}: CreateCategoryModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: '',
      description: '',
      image: '',
      parentCategory: null,
      brandsText: '',
      variantAttributesText: '',
      specTemplatesText: '',
      iconName: '',
      seoTitle: '',
      seoContent: '',
      faqs: [],
      displayOrder: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!isOpen) reset();
  }, [isOpen, reset]);

  const splitCsv = (raw?: string) =>
    raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];

  const handleFormSubmit = async (values: CategoryFormValues) => {
    const faqs = (values.faqs ?? []).filter(
      (f) => f.question.trim().length > 0 && f.answer.trim().length > 0,
    );

    try {
      await onSubmit({
        name: values.name,
        description: values.description || '',
        parentCategory: values.parentCategory || null,
        image: values.image || null,
        brands: splitCsv(values.brandsText),
        variantAttributes: splitCsv(values.variantAttributesText),
        specTemplates: splitCsv(values.specTemplatesText),
        iconName: values.iconName?.trim() || '',
        seoTitle: values.seoTitle?.trim() || '',
        seoContent: values.seoContent?.trim() || '',
        faqs,
        displayOrder: Number.isNaN(values.displayOrder) ? 0 : values.displayOrder,
        isActive: values.isActive,
      });
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <DialogTitle className="font-extrabold text-slate-900 dark:text-white text-base">
            Tạo danh mục mới
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="p-6 space-y-4 overflow-y-auto flex-1 flex flex-col"
        >
          <CategoryFormFields
            categoriesData={categoriesData}
            register={register}
            errors={errors}
            parentCategory={watch('parentCategory')}
            onParentChange={(id) => setValue('parentCategory', id)}
            isActive={watch('isActive')}
            onActiveChange={(active) => setValue('isActive', active)}
            faqs={watch('faqs') ?? []}
            onFaqsChange={(nextFaqs) => setValue('faqs', nextFaqs)}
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
              disabled={pending}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
            >
              {pending ? 'Đang tạo...' : 'Xác nhận'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
