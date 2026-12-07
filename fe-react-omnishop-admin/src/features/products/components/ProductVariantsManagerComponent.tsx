import { Layers3, Plus } from 'lucide-react';
import type { UseFieldArrayReturn, UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import type { Branch } from '@/types';
import type { ProductFormValues, ProductVariantValues } from '../product.schema';
import { ProductVariantRowComponent } from './ProductVariantRowComponent';

interface ProductVariantsManagerComponentProps {
  form: UseFormReturn<ProductFormValues>;
  variantFieldArray: UseFieldArrayReturn<ProductFormValues, 'variants'>;
  createEmptyVariant: () => ProductVariantValues;
  branches: Branch[];
  variantAttributes?: string[];
  onSelectVariantFile: (idx: number, file: File) => void;
  onRemoveVariant?: (idx: number) => void;
}

export function ProductVariantsManagerComponent({
  form,
  variantFieldArray,
  createEmptyVariant,
  branches,
  variantAttributes,
  onSelectVariantFile,
  onRemoveVariant,
}: ProductVariantsManagerComponentProps) {
  const { fields, append, remove } = variantFieldArray;
  const variantsError = form.formState.errors.variants?.message;

  return (
    <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-slate-700 uppercase flex items-center gap-1.5">
          <Layers3 size={14} className="text-didongviet-red" />
          Phiên bản biến thể ({fields.length})
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs text-didongviet-red font-bold cursor-pointer"
          onClick={() => append(createEmptyVariant())}
        >
          <Plus size={14} className="mr-1" />
          Thêm phiên bản
        </Button>
      </div>

      {variantsError && (
        <p className="text-xs text-red-500 font-medium">{variantsError}</p>
      )}

      <div className="space-y-4">
        {fields.map((field, idx) => (
          <ProductVariantRowComponent
            key={field.id}
            index={idx}
            form={form}
            branches={branches}
            variantAttributes={variantAttributes}
            canRemove={fields.length > 1}
            onRemove={() => (onRemoveVariant ? onRemoveVariant(idx) : remove(idx))}
            onSelectVariantFile={onSelectVariantFile}
          />
        ))}
      </div>
    </div>
  );
}
