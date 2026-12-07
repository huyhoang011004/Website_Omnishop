import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Branch, Category } from '@/types';
import { ProductBasicFieldsComponent } from '../components/ProductBasicFieldsComponent';
import { ProductImagesManagerComponent } from '../components/ProductImagesManagerComponent';
import { ProductSpecsEditorComponent } from '../components/ProductSpecsEditorComponent';
import { ProductVariantsManagerComponent } from '../components/ProductVariantsManagerComponent';
import { useProductForm } from '../hooks/useProductForm';

interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<unknown>;
  categories: Category[];
  branches: Branch[];
  isPending: boolean;
}

export function CreateProductModal({
  isOpen,
  onClose,
  onSubmit,
  categories,
  branches,
  isPending,
}: CreateProductModalProps) {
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
  } = useProductForm(null, onSubmit, isOpen);

  const selectedCategoryId = form.watch('category');
  const selectedCategory = categories.find((c) => c._id === selectedCategoryId);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b border-slate-100 bg-slate-50">
          <DialogTitle className="font-extrabold text-slate-900 text-base">
            Thêm sản phẩm mới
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
              {isPending ? 'Đang thêm...' : 'Thêm sản phẩm'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
