import { httpClient } from '@/lib/http-client';
import type { Product } from '@/types';
import type {
  ProductImageOrderItem,
  ProductListResponse,
  ProductMutationResponse,
} from './product.types';

interface RawProductListResponse {
  currentPage?: number;
  totalPages?: number;
  totalProducts?: number;
  totalCount?: number;
  products?: Product[];
  data?: Product[];
}

export const productService = {
  async getProducts(params: {
    page?: number;
    limit?: number;
    search?: string;
    branchId?: string;
    categorySlug?: string;
  }): Promise<ProductListResponse> {
    const path = params.categorySlug
      ? `/products/category/${params.categorySlug}`
      : '/products';

    const res = await httpClient.get<RawProductListResponse>(path, {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 8,
        search: params.search || undefined,
        branchId: params.branchId || undefined,
      },
    });

    return {
      currentPage: res.currentPage ?? params.page ?? 1,
      totalPages: res.totalPages ?? 1,
      totalProducts: res.totalProducts ?? res.totalCount ?? 0,
      products: res.products ?? res.data ?? [],
    };
  },

  toggleStatus(id: string): Promise<ProductMutationResponse> {
    return httpClient.patch<ProductMutationResponse>(`/products/${id}`);
  },

  hardDelete(id: string): Promise<ProductMutationResponse> {
    return httpClient.delete<ProductMutationResponse>(`/products/${id}`);
  },

  create(formData: FormData): Promise<ProductMutationResponse> {
    return httpClient.post<ProductMutationResponse>('/products', formData);
  },

  update(id: string, formData: FormData): Promise<ProductMutationResponse> {
    return httpClient.put<ProductMutationResponse>(`/products/${id}`, formData);
  },

  replaceImage(
    productId: string,
    imageId: string,
    formData: FormData,
  ): Promise<ProductMutationResponse> {
    return httpClient.put<ProductMutationResponse>(
      `/products/${productId}/images/${imageId}`,
      formData,
    );
  },

  deleteImage(productId: string, imageId: string): Promise<ProductMutationResponse> {
    return httpClient.delete<ProductMutationResponse>(
      `/products/${productId}/images/${imageId}`,
    );
  },

  reorderImages(
    productId: string,
    orders: ProductImageOrderItem[],
  ): Promise<ProductMutationResponse> {
    return httpClient.put<ProductMutationResponse>(
      `/products/${productId}/images/reorder`,
      orders,
    );
  },

  setThumbnail(productId: string, imageId: string): Promise<ProductMutationResponse> {
    return httpClient.put<ProductMutationResponse>(
      `/products/${productId}/images/${imageId}/thumbnail`,
      { imageId },
    );
  },
};
