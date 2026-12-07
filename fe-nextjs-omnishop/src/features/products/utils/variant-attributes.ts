import type { Product, ProductVariant } from '@/types/product';

export interface VariantAttributeGroup {
  key: string;
  values: string[];
}

export function getVariantAttributes(
  variant?: Partial<ProductVariant> | null,
): Record<string, string> {
  if (!variant) return {};

  const result: Record<string, string> = {};
  if (variant.attributes && typeof variant.attributes === 'object') {
    for (const [k, v] of Object.entries(variant.attributes)) {
      if (typeof v === 'string' && v.trim().length > 0) {
        result[k] = v.trim();
      }
    }
  }

  if (Object.keys(result).length > 0) {
    return result;
  }

  if (variant.color && variant.color.trim().length > 0) {
    result['Màu sắc'] = variant.color.trim();
  }
  if (variant.ram && variant.rom) {
    result['Cấu hình'] = `${variant.ram}/${variant.rom}`;
  } else if (variant.storage && variant.storage.trim().length > 0) {
    result['Dung lượng'] = variant.storage.trim();
  }

  return result;
}

export function getVariantAttributeGroups(
  variants: ProductVariant[],
  preferredKeys?: string[],
): VariantAttributeGroup[] {
  const keyOrder: string[] = [];
  const keySet = new Set<string>();

  if (Array.isArray(preferredKeys)) {
    for (const k of preferredKeys) {
      const trimmed = k.trim();
      if (trimmed && !keySet.has(trimmed)) {
        keySet.add(trimmed);
        keyOrder.push(trimmed);
      }
    }
  }

  const parsedVariants = variants.map((v) => getVariantAttributes(v));
  for (const attrs of parsedVariants) {
    for (const k of Object.keys(attrs)) {
      if (!keySet.has(k)) {
        keySet.add(k);
        keyOrder.push(k);
      }
    }
  }

  const groups: VariantAttributeGroup[] = [];
  for (const key of keyOrder) {
    const values: string[] = [];
    const valueSet = new Set<string>();
    for (const attrs of parsedVariants) {
      const val = attrs[key];
      if (val && !valueSet.has(val)) {
        valueSet.add(val);
        values.push(val);
      }
    }
    if (values.length > 0) {
      groups.push({ key, values });
    }
  }

  return groups;
}

export function findMatchingVariantIndex(
  variants: ProductVariant[],
  selectedAttrs: Record<string, string>,
  changedKey: string,
  changedValue: string,
): number {
  const desired: Record<string, string> = {
    ...selectedAttrs,
    [changedKey]: changedValue,
  };

  const exactIdx = variants.findIndex((v) => {
    const attrs = getVariantAttributes(v);
    return Object.entries(desired).every(([k, val]) => attrs[k] === val);
  });
  if (exactIdx !== -1) return exactIdx;

  return variants.findIndex((v) => getVariantAttributes(v)[changedKey] === changedValue);
}

export function formatVariantLabel(
  variant?: ProductVariant | null,
  fallbackColor?: string,
  fallbackStorage?: string,
  selectedAttributes?: Record<string, string> | null,
): string {
  if (selectedAttributes && typeof selectedAttributes === 'object') {
    const attrValues = Object.values(selectedAttributes)
      .map((v) => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean);
    if (attrValues.length > 0) {
      return attrValues.join(' - ');
    }
  }
  const attrs = getVariantAttributes(variant);
  const values = Object.values(attrs);
  if (values.length > 0) {
    return values.join(' - ');
  }
  const fallback = [fallbackColor, fallbackStorage].filter(
    (s): s is string => typeof s === 'string' && s.trim().length > 0,
  );
  return fallback.length > 0 ? fallback.join(' - ') : 'Mặc định';
}

export function getProductSpecsList(product: Product): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [];

  if (product.brand) {
    rows.push({ label: 'Thương hiệu', value: product.brand });
  }

  if (typeof product.category === 'object' && product.category !== null && product.category.name) {
    rows.push({ label: 'Danh mục', value: product.category.name });
  }

  if (Array.isArray(product.specs) && product.specs.length > 0) {
    for (const item of product.specs) {
      if (item.label && item.value) {
        rows.push({ label: item.label, value: item.value });
      }
    }
  } else if (product.specifications && typeof product.specifications === 'object') {
    for (const [label, value] of Object.entries(product.specifications)) {
      if (value !== null && value !== undefined && String(value).trim().length > 0) {
        rows.push({ label, value: String(value) });
      }
    }
  }

  if (product.isUsed) {
    rows.push({ label: 'Tình trạng', value: product.condition || 'Đã qua sử dụng' });
  }

  return rows;
}
