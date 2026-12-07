import type { Category, Product } from '@/types/product';
import type { HomeSectionItem } from '../services/home.service.ts';

export function collectDescendantCategoryIds(
  categories: Category[],
  targetCategoryId: string,
): Set<string> {
  const ids = new Set<string>([targetCategoryId]);

  const collectChildren = (node: Category) => {
    if (node._id) ids.add(String(node._id));
    if (Array.isArray(node.children)) {
      for (const child of node.children) {
        collectChildren(child);
      }
    }
  };

  const visit = (nodes: Category[]) => {
    for (const node of nodes) {
      if (String(node._id) === targetCategoryId) {
        collectChildren(node);
        return;
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children);
      }
    }
  };

  visit(categories);

  // Also support flat category lists linked via parentCategory
  let added = true;
  while (added) {
    added = false;
    for (const cat of categories) {
      const parentId =
        typeof cat.parentCategory === 'object' && cat.parentCategory !== null
          ? cat.parentCategory._id
          : cat.parentCategory;
      if (parentId && ids.has(String(parentId)) && cat._id && !ids.has(String(cat._id))) {
        ids.add(String(cat._id));
        added = true;
      }
    }
  }

  return ids;
}

export function filterProductsForSection(
  products: Product[],
  section: HomeSectionItem,
  categories: Category[] = [],
): Product[] {
  const sectionCatId =
    section.category && typeof section.category === 'object'
      ? section.category._id
      : section.category || null;
  const allowedCategoryIds = sectionCatId
    ? collectDescendantCategoryIds(categories, String(sectionCatId))
    : null;

  const brandSet = new Set(
    (section.brandFilter ?? []).map((b) => b.trim().toLowerCase()).filter(Boolean),
  );

  const filtered = products.filter((product) => {
    if (allowedCategoryIds) {
      const prodCatId =
        typeof product.category === 'object' && product.category !== null
          ? product.category._id
          : product.category;
      if (!prodCatId || !allowedCategoryIds.has(String(prodCatId))) {
        return false;
      }
    }
    if (brandSet.size > 0) {
      const prodBrand = (product.brand || '').trim().toLowerCase();
      if (!brandSet.has(prodBrand)) {
        return false;
      }
    }
    return true;
  });

  return filtered.slice(0, section.limit || 10);
}
