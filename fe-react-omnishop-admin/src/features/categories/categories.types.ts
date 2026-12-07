import type { Category, CategoryFaq } from '@/types';

export interface CategoryTreeNode extends Category {
  children?: CategoryTreeNode[];
}

export interface CategoryPayload {
  name: string;
  description?: string;
  parentCategory?: string | null;
  image?: string | null;
  brands?: string[];
  variantAttributes?: string[];
  specTemplates?: string[];
  iconName?: string;
  seoTitle?: string;
  seoContent?: string;
  faqs?: CategoryFaq[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface CategoryMutationResponse {
  message?: string;
  data?: Category;
}

export function getCategoryParentId(category: Category): string | null {
  if (!category.parentCategory) return null;
  if (typeof category.parentCategory === 'object') {
    return category.parentCategory._id;
  }
  return category.parentCategory;
}
