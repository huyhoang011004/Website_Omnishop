import { useEffect, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { Branch } from '@/types';
import type { ProductFormValues } from '../product.schema';

interface ProductVariantRowComponentProps {
  index: number;
  form: UseFormReturn<ProductFormValues>;
  branches: Branch[];
  variantAttributes?: string[];
  canRemove: boolean;
  onRemove: () => void;
  onSelectVariantFile: (idx: number, file: File) => void;
}

export function ProductVariantRowComponent({
  index,
  form,
  branches,
  variantAttributes,
  canRemove,
  onRemove,
  onSelectVariantFile,
}: ProductVariantRowComponentProps) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const [selectedBranchId, setSelectedBranchId] = useState(
    () => branches[0]?._id ?? '',
  );

  useEffect(() => {
    if (!selectedBranchId && branches.length > 0) {
      setSelectedBranchId(branches[0]._id);
    }
  }, [branches, selectedBranchId]);

  const inventory = watch(`variants.${index}.inventory`) ?? [];
  const attributes = watch(`variants.${index}.attributes`) ?? {};
  const variantErrors = errors.variants?.[index];
  const hasDynamicAttributes = Boolean(variantAttributes && variantAttributes.length > 0);

  const currentBranchStock =
    inventory.find((inv) => inv.branch === selectedBranchId)?.stock ?? 0;
  const totalStock = inventory.reduce((sum, inv) => sum + (Number(inv.stock) || 0), 0);

  const handleBranchStockChange = (newStockRaw: string) => {
    if (!selectedBranchId) return;
    const stockVal = Math.max(0, Number.parseInt(newStockRaw || '0', 10) || 0);
    const nextInventory = [...inventory];
    const existingIdx = nextInventory.findIndex((i) => i.branch === selectedBranchId);
    if (existingIdx >= 0) {
      nextInventory[existingIdx] = { branch: selectedBranchId, stock: stockVal };
    } else {
      nextInventory.push({ branch: selectedBranchId, stock: stockVal });
    }
    setValue(`variants.${index}.inventory`, nextInventory, { shouldDirty: true });
  };

  const colorRegister = register(`variants.${index}.color`);
  const ramRegister = register(`variants.${index}.ram`);
  const romRegister = register(`variants.${index}.rom`);

  const syncLegacyAttribute = (attrKey: 'Màu sắc' | 'RAM' | 'ROM', nextVal: string) => {
    const nextAttrs = { ...(form.getValues(`variants.${index}.attributes`) ?? {}) };
    if (nextVal.trim()) {
      nextAttrs[attrKey] = nextVal;
    } else {
      delete nextAttrs[attrKey];
    }
    if (attrKey === 'Màu sắc') {
      delete nextAttrs['Màu'];
    }
    setValue(`variants.${index}.attributes`, nextAttrs, { shouldDirty: true });
  };

  return (
    <div className="p-4 bg-white rounded-xl border border-slate-200 relative space-y-3 shadow-2xs">
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-3 top-3 text-red-500 hover:text-red-700 cursor-pointer"
          title="Xóa phiên bản"
        >
          <Trash2 size={14} />
        </button>
      )}

      {hasDynamicAttributes ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-6">
          {variantAttributes!.map((attrName) => (
            <div key={attrName}>
              <label className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
                {attrName}
              </label>
              <Input
                aria-label={attrName}
                value={attributes[attrName] ?? ''}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setValue(
                    `variants.${index}.attributes`,
                    { ...attributes, [attrName]: nextVal },
                    { shouldDirty: true },
                  );
                  if (attrName === 'Màu sắc' || attrName === 'Màu') {
                    setValue(`variants.${index}.color`, nextVal, { shouldDirty: true });
                  }
                }}
                placeholder={`Nhập ${attrName.toLowerCase()}`}
                className="h-8 text-xs"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-6">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
              Màu sắc
            </span>
            <Input
              {...colorRegister}
              onChange={(e) => {
                void colorRegister.onChange(e);
                syncLegacyAttribute('Màu sắc', e.target.value);
              }}
              placeholder="Titan Tự Nhiên"
              className="h-8 text-xs"
            />
            {variantErrors?.color && (
              <p className="text-[10px] text-red-500 mt-0.5">
                {variantErrors.color.message}
              </p>
            )}
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
              RAM
            </span>
            <Input
              {...ramRegister}
              onChange={(e) => {
                void ramRegister.onChange(e);
                syncLegacyAttribute('RAM', e.target.value);
              }}
              placeholder="8GB"
              className="h-8 text-xs"
            />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
              ROM / Dung lượng
            </span>
            <Input
              {...romRegister}
              onChange={(e) => {
                void romRegister.onChange(e);
                syncLegacyAttribute('ROM', e.target.value);
              }}
              placeholder="256GB"
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Giá nhập (VNĐ)
          </span>
          <Input
            {...register(`variants.${index}.importPrice`)}
            type="number"
            min={0}
            className="h-8 text-xs font-bold"
          />
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Giá bán (VNĐ) *
          </span>
          <Input
            {...register(`variants.${index}.price`)}
            type="number"
            min={0}
            className="h-8 text-xs font-bold"
          />
          {variantErrors?.price && (
            <p className="text-[10px] text-red-500 mt-0.5">
              {variantErrors.price.message}
            </p>
          )}
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Giá khuyến mãi (VNĐ)
          </span>
          <Input
            {...register(`variants.${index}.salePrice`)}
            type="number"
            min={0}
            className="h-8 text-xs font-bold text-didongviet-red"
          />
          {variantErrors?.salePrice && (
            <p className="text-[10px] text-red-500 mt-0.5">
              {variantErrors.salePrice.message}
            </p>
          )}
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Mã SKU *
          </span>
          <Input
            {...register(`variants.${index}.sku`)}
            placeholder="SKU-001"
            className="h-8 text-xs font-mono"
          />
          {variantErrors?.sku && (
            <p className="text-[10px] text-red-500 mt-0.5">
              {variantErrors.sku.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-dashed border-slate-100">
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Chi nhánh tồn kho
          </span>
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="w-full h-8 px-2 border border-slate-200 rounded-lg bg-white text-xs outline-hidden"
          >
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Tồn kho chi nhánh
          </span>
          <Input
            type="number"
            min={0}
            value={currentBranchStock}
            onChange={(e) => handleBranchStockChange(e.target.value)}
            className="h-8 text-xs font-bold"
          />
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Tổng tồn hệ thống
          </span>
          <Input
            readOnly
            value={`${totalStock} SP`}
            className="h-8 text-xs bg-slate-50 font-bold text-emerald-600 border-none"
          />
        </div>
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">
            Ảnh biến thể (File)
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelectVariantFile(index, file);
            }}
            className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
