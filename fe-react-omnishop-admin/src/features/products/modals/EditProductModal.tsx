import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Branch, Category, Product } from '@/types';
import { ProductBasicFieldsComponent } from '../components/ProductBasicFieldsComponent';
import { ProductImagesManagerComponent } from '../components/ProductImagesManagerComponent';
import { ProductSpecsEditorComponent } from '../components/ProductSpecsEditorComponent';
import { ProductVariantsManagerComponent } from '../components/ProductVariantsManagerComponent';
import { useProductForm } from '../hooks/useProductForm';

interface EditProductModalProps {
  product: Product | null;
  onClose: () => void;
  onSubmit: (id: string, formData: FormData) => Promise<unknown>;
  categories: Category[];
  branches: Branch[];
  isPending: boolean;
}

export function EditProductModal({
  product,
  onClose,
  onSubmit,
  categories,
  branches,
  isPending,
}: EditProductModalProps) {
  const {
    form,
    variantFieldArray,
    createEmptyVariant,
    imageSlots,
    addImageFiles,
    addImageUrl,
    removeImageSlot,
    setThumbnailSlot,
    setVariantFile,
    removeVariant,
    handleSubmit,
  } = useProductForm(
    product,
    (formData) => {
      if (!product) return Promise.resolve();
      return onSubmit(product._id, formData);
    },
    Boolean(product),
  );

  const selectedCategoryId = form.watch('category');
  const selectedCategory = categories.find((c) => c._id === selectedCategoryId);

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b border-slate-100 bg-slate-50">
          <DialogTitle className="font-extrabold text-slate-900 text-base">
            Cập nhật thông tin sản phẩm
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-6 space-y-5 overflow-y-auto flex-1 text-sm"
        >
          <ProductImagesManagerComponent
            imageSlots={imageSlots}
            onAddFiles={addImageFiles}
            onAddUrl={addImageUrl}
            onRemoveSlot={removeImageSlot}
            onSetThumbnail={setThumbnailSlot}
          />

          <ProductBasicFieldsComponent form={form} categories={categories} />

          <ProductVariantsManagerComponent
            form={form}
            variantFieldArray={variantFieldArray}
            createEmptyVariant={createEmptyVariant}
            branches={branches}
            variantAttributes={selectedCategory?.variantAttributes}
            onSelectVariantFile={setVariantFile}
            onRemoveVariant={removeVariant}
          />

          <ProductSpecsEditorComponent
            form={form}
            specTemplates={selectedCategory?.specTemplates}
          />

          <DialogFooter className="pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl py-5 px-4 font-semibold text-xs cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-didongviet-red hover:bg-red-700 text-white rounded-xl py-5 px-4 font-semibold text-xs shadow-md cursor-pointer"
            >
              {isPending ? 'Đang cập nhật...' : 'Cập nhật sản phẩm'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
