import { httpClient } from '@/lib/http-client';
import { productService } from '@/features/products/product.service';
import type {
  CreateReceiptPayload,
  InventoryProduct,
  PaginatedInventoryResponse,
  PaginatedReceiptsResponse,
  StockFilterType,
  StockReceipt,
  UpdateStockPayload,
} from './inventory.types';

interface PaginationMeta {
  page?: number;
  totalPages?: number;
  totalItems?: number;
}

interface RawInventoryResponse {
  data?: InventoryProduct[];
  pagination?: PaginationMeta;
  currentThreshold?: number;
}

interface RawReceiptsResponse {
  data?: StockReceipt[];
  pagination?: PaginationMeta;
}

interface RawThresholdResponse {
  data?: {
    lowStockThreshold?: number;
  };
}

interface RawSingleProductResponse {
  data?: InventoryProduct;
}

interface RawSearchProductsResponse {
  data?: InventoryProduct[];
}

interface MutationResponse {
  success?: boolean;
  message?: string;
}

export const inventoryService = {
  async getThreshold(): Promise<number> {
    const res = await httpClient.get<RawThresholdResponse>('/inventory/threshold');
    return res.data?.lowStockThreshold ?? 5;
  },

  updateThreshold(threshold: number): Promise<MutationResponse> {
    return httpClient.put<MutationResponse>('/inventory/threshold', { threshold });
  },

  async getLowStockProducts(params: {
    threshold?: number;
    page?: number;
    limit?: number;
    category?: string;
  }): Promise<PaginatedInventoryResponse> {
    const res = await httpClient.get<RawInventoryResponse>('/inventory/low-stock', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        threshold: params.threshold,
        category: params.category || undefined,
      },
    });
    return {
      currentPage: res.pagination?.page ?? params.page ?? 1,
      totalPages: res.pagination?.totalPages ?? 1,
      totalItems: res.pagination?.totalItems ?? 0,
      products: res.data ?? [],
      currentThreshold: res.currentThreshold ?? 5,
    };
  },

  async getOutOfStockProducts(params: {
    page?: number;
    limit?: number;
    category?: string;
  }): Promise<PaginatedInventoryResponse> {
    const res = await httpClient.get<RawInventoryResponse>('/inventory/out-of-stock', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        category: params.category || undefined,
      },
    });
    return {
      currentPage: res.pagination?.page ?? params.page ?? 1,
      totalPages: res.pagination?.totalPages ?? 1,
      totalItems: res.pagination?.totalItems ?? 0,
      products: res.data ?? [],
    };
  },

  async getProductsByBranch(params: {
    branchId: string;
    page?: number;
    limit?: number;
    category?: string;
    stockFilter?: StockFilterType;
  }): Promise<PaginatedInventoryResponse> {
    const res = await httpClient.get<RawInventoryResponse>('/inventory/by-branch', {
      params: {
        branchId: params.branchId,
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        stockFilter: params.stockFilter ?? 'all',
        category: params.category || undefined,
      },
    });
    return {
      currentPage: res.pagination?.page ?? params.page ?? 1,
      totalPages: res.pagination?.totalPages ?? 1,
      totalItems: res.pagination?.totalItems ?? 0,
      products: res.data ?? [],
    };
  },

  async getAllProducts(params: {
    page?: number;
    limit?: number;
    categorySlug?: string;
  }): Promise<PaginatedInventoryResponse> {
    const res = await productService.getProducts({
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      categorySlug: params.categorySlug,
    });
    return {
      currentPage: res.currentPage,
      totalPages: res.totalPages,
      totalItems: res.totalProducts,
      products: res.products as InventoryProduct[],
    };
  },

  async searchProducts(query: string): Promise<PaginatedInventoryResponse> {
    const trimmed = query.trim();
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(trimmed);
    if (isObjectId) {
      try {
        const res = await httpClient.get<RawSingleProductResponse | InventoryProduct>(
          `/products/${trimmed}`,
        );
        const item = 'data' in res && res.data ? res.data : (res as InventoryProduct);
        if (item?._id) {
          return { currentPage: 1, totalPages: 1, totalItems: 1, products: [item] };
        }
      } catch {
        // Fallback to text search
      }
    }

    const isSku = /^[a-zA-Z0-9_-]+$/.test(trimmed) && trimmed.length >= 3;
    if (isSku) {
      try {
        const res = await httpClient.get<RawSingleProductResponse>(
          `/products/sku/${trimmed}`,
        );
        if (res.data?._id) {
          return { currentPage: 1, totalPages: 1, totalItems: 1, products: [res.data] };
        }
      } catch {
        // Fallback to text search
      }
    }

    const res = await httpClient.get<RawSearchProductsResponse>('/products/search', {
      params: { q: trimmed },
    });
    const list = res.data ?? [];
    return {
      currentPage: 1,
      totalPages: 1,
      totalItems: list.length,
      products: list,
    };
  },

  updateStock(payload: UpdateStockPayload): Promise<MutationResponse> {
    return httpClient.put<MutationResponse>('/inventory/update-stock', payload);
  },

  async getStockReceipts(params: {
    page?: number;
    limit?: number;
    branch?: string;
    product?: string;
  }): Promise<PaginatedReceiptsResponse> {
    const res = await httpClient.get<RawReceiptsResponse>('/inventory/stock-receipts', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 8,
        branch: params.branch || undefined,
        product: params.product || undefined,
      },
    });
    return {
      currentPage: res.pagination?.page ?? params.page ?? 1,
      totalPages: res.pagination?.totalPages ?? 1,
      totalItems: res.pagination?.totalItems ?? 0,
      receipts: res.data ?? [],
    };
  },

  createStockReceipt(payload: CreateReceiptPayload): Promise<MutationResponse> {
    return httpClient.post<MutationResponse>('/inventory/stock-receipts', payload);
  },

  cancelStockReceipt(receiptId: string): Promise<MutationResponse> {
    return httpClient.put<MutationResponse>(`/inventory/stock-receipts/${receiptId}/cancel`);
  },
};
