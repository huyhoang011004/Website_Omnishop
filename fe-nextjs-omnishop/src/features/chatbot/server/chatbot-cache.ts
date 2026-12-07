import type { Blog } from '@/types/blog';
import type { Category, Product } from '@/types/product';
import {
  DEFAULT_PUBLIC_SETTINGS,
  type PublicStoreSettings,
} from '@/features/settings/services/settings.service';

const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';
const CACHE_TTL = 5 * 60 * 1000;

let productsCache: Product[] = [];
let categoriesCache: Category[] = [];
let blogsCache: Blog[] = [];
let settingsCache: PublicStoreSettings = DEFAULT_PUBLIC_SETTINGS;

let lastFetchProducts = 0;
let lastFetchCategories = 0;
let lastFetchBlogs = 0;
let lastFetchSettings = 0;

export async function getProductsFromDB(): Promise<Product[]> {
  const now = Date.now();
  if (productsCache.length > 0 && now - lastFetchProducts < CACHE_TTL) {
    return productsCache;
  }
  try {
    const res = await fetch(`${BACKEND_URL}/products?limit=100&isActive=true`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    const list = data.products || data.data || [];
    if (Array.isArray(list) && list.length > 0) {
      productsCache = list as Product[];
      lastFetchProducts = now;
    }
    return productsCache;
  } catch (e) {
    console.error('Fetch products error:', e);
    return productsCache;
  }
}

export async function getCategoriesFromDB(): Promise<Category[]> {
  const now = Date.now();
  if (categoriesCache.length > 0 && now - lastFetchCategories < CACHE_TTL) {
    return categoriesCache;
  }
  try {
    const res = await fetch(`${BACKEND_URL}/categories`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    const list = data.data || data;
    if (Array.isArray(list) && list.length > 0) {
      categoriesCache = list as Category[];
      lastFetchCategories = now;
    }
    return categoriesCache;
  } catch (e) {
    console.error('Fetch categories error:', e);
    return categoriesCache;
  }
}

export async function getSettingsFromDB(): Promise<PublicStoreSettings> {
  const now = Date.now();
  if (lastFetchSettings > 0 && now - lastFetchSettings < CACHE_TTL) {
    return settingsCache;
  }
  try {
    const res = await fetch(`${BACKEND_URL}/settings/public`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    if (data?.data) {
      settingsCache = { ...DEFAULT_PUBLIC_SETTINGS, ...data.data };
      lastFetchSettings = now;
    }
    return settingsCache;
  } catch (e) {
    console.error('Fetch settings error:', e);
    return settingsCache;
  }
}

export async function getBlogsFromDB(): Promise<Blog[]> {
  const now = Date.now();
  if (blogsCache.length > 0 && now - lastFetchBlogs < CACHE_TTL) {
    return blogsCache;
  }
  try {
    const res = await fetch(`${BACKEND_URL}/blogs?limit=10`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    const list = data.blogs || data.data || [];
    if (Array.isArray(list) && list.length > 0) {
      blogsCache = list as Blog[];
      lastFetchBlogs = now;
    }
    return blogsCache;
  } catch (e) {
    console.error('Fetch blogs error:', e);
    return blogsCache;
  }
}
