import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { branchesService } from '@/features/branches/branches.service';
import { categoriesService } from '@/features/categories/categories.service';
import type { CategoryTreeNode } from '@/features/categories/categories.types';
import { extractErrorMessage } from '@/lib/error-handler';
import type { Category, Product } from '@/types';
import { productService } from '../product.service';

function flattenCategoryTree(nodes: CategoryTreeNode[]): Category[] {
  const flat: Category[] = [];
  const walk = (node: CategoryTreeNode, parentId: string | null = null) => {
    const { children, ...rest } = node;
    flat.push({
      ...rest,
      parentCategory: rest.parentCategory || parentId,
    });
    if (children && children.length > 0) {
      children.forEach((child) => walk(child, node._id));
    }
  };
  nodes.forEach((n) => walk(n));
  return flat;
}

export function useProductList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: categoriesService.getAll,
    staleTime: 5 * 60 * 1000,
  });

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    queryFn: branchesService.getAll,
    staleTime: 5 * 60 * 1000,
  });

  const categories = useMemo(
    () => flattenCategoryTree(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const branches = branchesQuery.data ?? [];

  const categorySlug = useMemo(() => {
    if (!selectedCategoryId) return undefined;
    return categories.find((c) => c._id === selectedCategoryId)?.slug;
  }, [categories, selectedCategoryId]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedCategoryId, selectedBranchId]);

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', page, search, categorySlug, selectedBranchId],
    queryFn: () =>
      productService.getProducts({
        page,
        limit: 8,
        search,
        branchId: selectedBranchId || undefined,
        categorySlug,
      }),
  });

  const invalidateProducts = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
  };

  const toggleStatusMutation = useMutation({
    mutationFn: (id: string) => productService.toggleStatus(id),
    onSuccess: (_, id) => {
      const current = productsQuery.data?.products.find((p) => p._id === id);
      toast.success(
        current?.isActive
          ? 'Đã ẩn sản phẩm thành công!'
          : 'Đã hiện sản phẩm thành công!',
      );
      invalidateProducts();
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Không thể đổi trạng thái sản phẩm'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.hardDelete(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa sản phẩm thành công!');
      setDeletingProduct(null);
      invalidateProducts();
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Không thể xóa sản phẩm'));
    },
  });

  const createMutation = useMutation({
    mutationFn: (formData: FormData) => productService.create(formData),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã tạo sản phẩm thành công!');
      setCreateOpen(false);
      invalidateProducts();
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Tạo sản phẩm thất bại'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) =>
      productService.update(id, formData),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật sản phẩm thành công!');
      setEditingProduct(null);
      invalidateProducts();
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Cập nhật sản phẩm thất bại'));
    },
  });

  return {
    products: productsQuery.data?.products ?? [],
    currentPage: productsQuery.data?.currentPage ?? page,
    totalPages: productsQuery.data?.totalPages ?? 1,
    totalProducts: productsQuery.data?.totalProducts ?? 0,
    isLoading: productsQuery.isLoading,
    page,
    setPage,
    search,
    setSearch,
    selectedCategoryId,
    setSelectedCategoryId,
    selectedBranchId,
    setSelectedBranchId,
    categories,
    branches,
    createOpen,
    setCreateOpen,
    editingProduct,
    setEditingProduct,
    deletingProduct,
    setDeletingProduct,
    toggleStatus: (id: string) => toggleStatusMutation.mutate(id),
    deleteProduct: (id: string) => deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,
    createProduct: (formData: FormData) => createMutation.mutateAsync(formData),
    isCreating: createMutation.isPending,
    updateProduct: (id: string, formData: FormData) =>
      updateMutation.mutateAsync({ id, formData }),
    isUpdating: updateMutation.isPending,
  };
}
