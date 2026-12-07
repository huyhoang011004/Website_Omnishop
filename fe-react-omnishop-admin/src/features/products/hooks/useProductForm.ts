import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import type { Product } from '@/types';
import {
  productFormSchema,
  type ProductFormValues,
  type ProductVariantValues,
} from '../product.schema';
import type { ProductImageSlot } from '../product.types';

function createEmptyVariant(): ProductVariantValues {
  return {
    color: '',
    ram: '',
    rom: '',
    attributes: {},
    importPrice: 0,
    price: 0,
    salePrice: undefined,
    sku: '',
    variantImage: '',
    inventory: [],
  };
}

function mapProductToFormValues(product?: Product | null): ProductFormValues {
  if (!product) {
    return {
      name: '',
      category: '',
      brand: '',
      video: '',
      isUsed: false,
      discountDMember: 1,
      tradeInBonus: 0,
      description: '',
      specs: [],
      variants: [createEmptyVariant()],
    };
  }

  const categoryId =
    typeof product.category === 'string'
      ? product.category
      : product.category?._id ?? '';

  const mappedVariants: ProductVariantValues[] =
    product.variants && product.variants.length > 0
      ? product.variants.map((v) => ({
          color: v.color || '',
          ram: v.ram || '',
          rom: v.rom || '',
          attributes: v.attributes ?? {
            ...(v.color ? { 'Màu sắc': v.color } : {}),
            ...(v.ram ? { RAM: v.ram } : {}),
            ...(v.rom ? { ROM: v.rom } : {}),
          },
          importPrice: Number(v.importPrice) || 0,
          price: Number(v.price) || 0,
          salePrice:
            v.salePrice !== undefined && v.salePrice !== ''
              ? Number(v.salePrice)
              : undefined,
          sku: v.sku || '',
          variantImage: v.variantImage || '',
          inventory: (v.inventory ?? []).map((inv) => ({
            branch: typeof inv.branch === 'string' ? inv.branch : inv.branch._id,
            stock: Number(inv.stock) || 0,
          })),
        }))
      : [createEmptyVariant()];

  return {
    name: product.name || '',
    category: categoryId,
    brand: product.brand || '',
    video: product.video || '',
    isUsed: Boolean(product.isUsed),
    discountDMember: product.discountDMember ?? 1,
    tradeInBonus: product.tradeInBonus ?? 0,
    description: product.description || '',
    specs: (product.specs ?? []).map((s) => ({ label: s.label, value: s.value })),
    variants: mappedVariants,
  };
}

function mapProductImages(product?: Product | null): ProductImageSlot[] {
  if (!product?.images) return [];
  return product.images.map((img, idx) => ({
    id: img._id || `existing-${idx}`,
    existingId: img._id,
    url: img.url,
    isThumbnail: Boolean(img.isThumbnail),
    isNew: false,
  }));
}

export function useProductForm(
  product: Product | null | undefined,
  onSubmitFormData: (formData: FormData) => Promise<unknown>,
  isOpen = true,
) {
  const [imageSlots, setImageSlots] = useState<ProductImageSlot[]>(() =>
    mapProductImages(product),
  );
  const [variantFiles, setVariantFiles] = useState<Record<number, File>>({});

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema) as never,
    defaultValues: mapProductToFormValues(product),
  });

  const variantFieldArray = useFieldArray({
    control: form.control,
    name: 'variants',
  });

  useEffect(() => {
    if (!isOpen) return;
    form.reset(mapProductToFormValues(product));
    setImageSlots((prev) => {
      prev.forEach((s) => {
        if (s.file && s.url.startsWith('blob:')) URL.revokeObjectURL(s.url);
      });
      return mapProductImages(product);
    });
    setVariantFiles({});
  }, [product, isOpen, form]);

  const addImageFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImageSlots((prev) => {
      const next = [...prev];
      Array.from(files).forEach((file) => {
        if (next.length >= 6) return;
        next.push({
          id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: URL.createObjectURL(file),
          file,
          isThumbnail: next.length === 0,
          isNew: true,
        });
      });
      return next;
    });
  }, []);

  const addImageUrl = useCallback((url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setImageSlots((prev) => {
      if (prev.length >= 6) return prev;
      return [
        ...prev,
        {
          id: `url-${Date.now()}`,
          url: trimmed,
          isThumbnail: prev.length === 0,
          isNew: true,
        },
      ];
    });
  }, []);

  const removeImageSlot = useCallback((slotId: string) => {
    setImageSlots((prev) => {
      const target = prev.find((s) => s.id === slotId);
      if (target?.file && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      const remaining = prev.filter((s) => s.id !== slotId);
      if (remaining.length > 0 && !remaining.some((s) => s.isThumbnail)) {
        remaining[0] = { ...remaining[0], isThumbnail: true };
      }
      return remaining;
    });
  }, []);

  const setThumbnailSlot = useCallback((slotId: string) => {
    setImageSlots((prev) =>
      prev.map((s) => ({ ...s, isThumbnail: s.id === slotId })),
    );
  }, []);

  const handleSubmit = form.handleSubmit(async (values) => {
    const formData = new FormData();
    formData.append('name', values.name);
    formData.append('category', values.category);
    formData.append('brand', values.brand);
    formData.append('video', values.video || '');
    formData.append('isUsed', String(values.isUsed));
    formData.append('discountDMember', String(values.discountDMember));
    formData.append('tradeInBonus', String(values.tradeInBonus));
    formData.append('description', values.description || '');
    const nonEmptySpecs = (values.specs ?? []).filter(
      (s) => s.label.trim().length > 0 && s.value.trim().length > 0,
    );
    formData.append('specs', JSON.stringify(nonEmptySpecs));
    formData.append('variants', JSON.stringify(values.variants));

    // Put thumbnail first because BE sets isThumbnail: result.length === 0
    const orderedSlots = [...imageSlots].sort(
      (a, b) => Number(b.isThumbnail) - Number(a.isThumbnail),
    );
    let nextFileIndex = 0;
    const filesToUpload: File[] = [];
    const imagesState = orderedSlots.map((slot) => {
      if (slot.file) {
        const fileIndex = nextFileIndex++;
        filesToUpload.push(
          new File([slot.file], `prodimg_${fileIndex}_${slot.file.name}`, {
            type: slot.file.type,
          }),
        );
        return { type: 'file' as const, fileIndex };
      }
      return { type: 'url' as const, url: slot.url };
    });

    if (imagesState.length > 0) {
      formData.append('imagesState', JSON.stringify(imagesState));
    }
    filesToUpload.forEach((renamedFile) => {
      formData.append('images', renamedFile);
    });
    Object.entries(variantFiles).forEach(([idx, file]) => {
      const renamedVariantFile = new File([file], `variant_${idx}_${file.name}`, {
        type: file.type,
      });
      formData.append('variantImages', renamedVariantFile);
    });

    await onSubmitFormData(formData);
  });

  const removeVariant = useCallback(
    (removeIndex: number) => {
      variantFieldArray.remove(removeIndex);
      setVariantFiles((prev) => {
        const next: Record<number, File> = {};
        Object.entries(prev).forEach(([keyStr, file]) => {
          const idx = Number(keyStr);
          if (idx < removeIndex) next[idx] = file;
          else if (idx > removeIndex) next[idx - 1] = file;
        });
        return next;
      });
    },
    [variantFieldArray],
  );

  return {
    form,
    variantFieldArray,
    createEmptyVariant,
    imageSlots,
    addImageFiles,
    addImageUrl,
    removeImageSlot,
    setThumbnailSlot,
    setVariantFile: (idx: number, file: File) =>
      setVariantFiles((prev) => ({ ...prev, [idx]: file })),
    removeVariant,
    handleSubmit,
  };
}
