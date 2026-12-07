import type { Category, Product } from '@/types/product';

export function getProductPrice(p: Product): number {
  const firstVariant = p.variants?.[0];
  return Number(p.priceRange?.min || firstVariant?.salePrice || firstVariant?.price || 0);
}

export function formatProductPrice(p: Product): string {
  const price = getProductPrice(p);
  return price ? `${new Intl.NumberFormat('vi-VN').format(price)}đ` : 'Liên hệ';
}

function flattenCategories(categories: Category[]): Category[] {
  const result: Category[] = [];
  const visit = (nodes: Category[]) => {
    for (const node of nodes) {
      result.push(node);
      if (Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children);
      }
    }
  };
  visit(categories);
  return result;
}

export function matchCategoryFromMessage(
  message: string,
  categories: Category[],
): Category | null {
  const msg = message.toLowerCase();
  const sorted = flattenCategories(categories).sort((a, b) => b.name.length - a.name.length);
  for (const cat of sorted) {
    const name = cat.name.toLowerCase();
    const slug = (cat.slug || '').toLowerCase().replace(/-/g, ' ');
    if (msg.includes(name) || (slug.length > 1 && msg.includes(slug))) {
      return cat;
    }
  }
  return null;
}

export function matchBrandFromMessage(
  message: string,
  products: Product[],
): string | null {
  const msg = message.toLowerCase();
  const brands = Array.from(
    new Set(products.map((p) => p.brand).filter((b): b is string => Boolean(b?.trim()))),
  ).sort((a, b) => b.length - a.length);

  for (const brand of brands) {
    if (msg.includes(brand.toLowerCase())) {
      return brand;
    }
  }
  return null;
}

function collectCategoryIdsAndSlugs(category: Category): {
  ids: Set<string>;
  slugs: Set<string>;
  names: Set<string>;
} {
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const names = new Set<string>();
  const visit = (node: Category) => {
    if (node._id) ids.add(node._id);
    if (node.slug) slugs.add(node.slug.toLowerCase());
    if (node.name) names.add(node.name.toLowerCase());
    if (Array.isArray(node.children)) {
      node.children.forEach(visit);
    }
  };
  visit(category);
  return { ids, slugs, names };
}

export function filterByCategory(products: Product[], category: Category): Product[] {
  const { ids, slugs, names } = collectCategoryIdsAndSlugs(category);

  return products.filter((p) => {
    if (!p.category) return false;
    if (typeof p.category === 'string') {
      return ids.has(p.category);
    }
    return (
      ids.has(p.category._id) ||
      (p.category.slug ? slugs.has(p.category.slug.toLowerCase()) : false) ||
      names.has(p.category.name.toLowerCase())
    );
  });
}

export function filterByBrand(products: Product[], brand: string): Product[] {
  const b = brand.toLowerCase();
  return products.filter((p) => {
    const name = (p.name || '').toLowerCase();
    const pBrand = (p.brand || '').toLowerCase();
    return name.includes(b) || pBrand.includes(b);
  });
}

export function filterByPrice(
  products: Product[],
  min: number | null,
  max: number | null,
): Product[] {
  return products.filter((p) => {
    const pVal = getProductPrice(p);
    if (!pVal) return false;
    if (min !== null && pVal < min) return false;
    if (max !== null && pVal > max) return false;
    return true;
  });
}

const STOPWORDS = new Set([
  'tôi', 'mình', 'em', 'anh', 'chị', 'bạn', 'shop', 'cửa', 'hàng',
  'mua', 'tìm', 'kiếm', 'cần', 'muốn', 'xem', 'cho', 'hỏi', 'tư', 'vấn',
  'có', 'không', 'nào', 'gì', 'ạ', 'nhé', 'giá', 'rẻ', 'tốt', 'đẹp',
  'dưới', 'trên', 'tầm', 'khoảng', 'đến', 'triệu', 'tr', 'nghìn', 'ngàn', 'k',
  'sản', 'phẩm', 'loại', 'dòng', 'chính', 'hãng',
]);

export function filterByKeywords(products: Product[], message: string): Product[] {
  const tokens = message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));

  if (tokens.length === 0) return products;

  const scored = products
    .map((p) => {
      const specsText = Array.isArray(p.specs)
        ? p.specs.map((s) => `${s.label} ${s.value}`).join(' ')
        : '';
      const haystack = `${p.name} ${p.brand} ${p.description || ''} ${specsText}`.toLowerCase();
      const hits = tokens.filter((t) => haystack.includes(t)).length;
      return { product: p, hits };
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  return scored.map((item) => item.product);
}

export function formatProductList(products: Product[]): string {
  if (products.length === 0) return '';
  return products
    .slice(0, 3)
    .map((p) => `• ${p.name || ''} - ${formatProductPrice(p)}`)
    .join('\n');
}
