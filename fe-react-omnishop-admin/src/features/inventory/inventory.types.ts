import type { Branch, Category, Product } from '@/types';

export type StockFilterType = 'all' | 'low-stock' | 'out-of-stock';

export interface InventoryEntry {
  branch: string | Branch;
  stock: number;
}

export interface InventoryVariant {
  _id?: string;
  id?: string;
  color: string;
  ram?: string;
  rom?: string;
  price: number | string;
  salePrice?: number | string;
  sku?: string;
  inventory?: InventoryEntry[];
}

export interface InventoryProduct extends Omit<Product, 'variants' | 'category'> {
  category?: string | Category;
  thumbnail?: string;
  variants: InventoryVariant[];
}

export interface StockReceiptUser {
  _id?: string;
  name?: string;
  email?: string;
}

export interface StockReceipt {
  _id: string;
  receiptNumber: string;
  product?: {
    _id?: string;
    name?: string;
  } | null;
  variantIndex: number;
  branch?: {
    _id?: string;
    name?: string;
  } | null;
  quantity: number;
  createdBy?: StockReceiptUser | null;
  receiptDate: string;
  notes?: string;
  status: 'completed' | 'cancelled' | string;
}

export interface PaginatedInventoryResponse {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  products: InventoryProduct[];
  currentThreshold?: number;
}

export interface PaginatedReceiptsResponse {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  receipts: StockReceipt[];
}

export interface UpdateStockPayload {
  productId: string;
  variantIndex: number;
  branchId: string;
  newStock: number;
}

export interface CreateReceiptPayload {
  productId: string;
  variantIndex: number;
  branchId: string;
  quantity: number;
  notes?: string;
}

export interface SelectedInventoryTarget {
  product: InventoryProduct;
  variantIndex: number;
  branchId: string;
  currentStock: number;
}

export function getInventoryBranchId(branchRef: InventoryEntry['branch']): string {
  return typeof branchRef === 'string' ? branchRef : branchRef._id;
}
