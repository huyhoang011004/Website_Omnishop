'use client';

import { Layers } from 'lucide-react';
import type { ProductVariant } from '@/types/product';
import {
  findMatchingVariantIndex,
  getVariantAttributeGroups,
  getVariantAttributes,
} from '@/features/products/utils/variant-attributes';

interface ProductVariantPickerProps {
  variants: ProductVariant[];
  selectedVariantIdx: number;
  setSelectedVariantIdx: (idx: number) => void;
  setActiveImage: (url: string) => void;
  preferredKeys?: string[];
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function ProductVariantPicker({
  variants,
  selectedVariantIdx,
  setSelectedVariantIdx,
  setActiveImage,
  preferredKeys,
}: ProductVariantPickerProps) {
  if (!variants || variants.length === 0) return null;

  const activeVariant = variants[selectedVariantIdx] ?? variants[0];
  const selectedAttrs = getVariantAttributes(activeVariant);
  const groups = getVariantAttributeGroups(variants, preferredKeys);

  const updateImageForVariant = (v: ProductVariant) => {
    if (!v.variantImage) return;
    const imgUrl = v.variantImage.startsWith('http')
      ? v.variantImage
      : `${API_BASE}${v.variantImage}`;
    setActiveImage(imgUrl);
  };

  const handleSelectAttribute = (key: string, value: string) => {
    const matchIdx = findMatchingVariantIndex(variants, selectedAttrs, key, value);
    if (matchIdx !== -1) {
      setSelectedVariantIdx(matchIdx);
      updateImageForVariant(variants[matchIdx]);
    }
  };

  return (
    <div className='space-y-3.5'>
      {groups.map((group) => {
        const currentValue = selectedAttrs[group.key];
        return (
          <div key={group.key} className='space-y-1.5'>
            <span className='text-[10px] font-black text-slate-800 uppercase block tracking-wider flex items-center gap-1.5'>
              <Layers size={12} className='text-primary' />
              <span>Chọn {group.key}</span>
            </span>
            <div className='flex flex-wrap gap-2'>
              {group.values.map((val) => {
                const isSelected = val === currentValue;
                const matching = variants.filter(
                  (v) => getVariantAttributes(v)[group.key] === val,
                );
                const minValPrice = Math.min(
                  ...matching.map((v) => Number(v.salePrice ?? v.price ?? 0)),
                );

                return (
                  <button
                    key={val}
                    type='button'
                    onClick={() => handleSelectAttribute(group.key, val)}
                    className={`px-3 py-2 rounded-lg border text-left cursor-pointer transition-all text-xs font-bold flex flex-col justify-between min-w-[90px] ${
                      isSelected
                        ? 'border-primary bg-red-50/20 text-primary shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span>{val}</span>
                    <span className='text-[9px] font-semibold text-slate-400 font-mono mt-0.5'>
                      {formatVND(minValPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
