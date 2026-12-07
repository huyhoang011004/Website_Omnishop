import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import type { Category } from '@/types';
import { categoriesService } from '../categories.service';
import {
  getCategoryParentId,
  type CategoryPayload,
  type CategoryTreeNode,
} from '../categories.types';

export const CATEGORIES_QUERY_KEY = ['admin', 'categories'] as const;

function flattenCategoryTree(nodes: CategoryTreeNode[]): Category[] {
  const flatList: Category[] = [];

  const recurse = (node: CategoryTreeNode, parentId: string | null = null) => {
    const { children, ...catData } = node;
    flatList.push({
      ...catData,
      parentCategory: catData.parentCategory ?? parentId,
    });
    if (children && children.length > 0) {
      children.forEach((child) => recurse(child, node._id));
    }
  };

  nodes.forEach((node) => recurse(node));
  return flatList;
}

export function useCategories() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAdminAuthStore((state) => state.user);

  const [categorySearch, setCategorySearch] = useState('');
  const [parentFilter, setParentFilter] = useState('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  useEffect(() => {
    if (currentUser && currentUser.role === 'staff') {
      navigate('/', { replace: true });
    }
  }, [currentUser, navigate]);

  const categoriesQuery = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const tree = await categoriesService.getAll();
      return flattenCategoryTree(tree);
    },
  });

  const categoriesData = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  const filteredCategories = useMemo(() => {
    return categoriesData.filter((c) => {
      const matchesSearch = c.name
        .toLowerCase()
        .includes(categorySearch.toLowerCase());

      const pId = getCategoryParentId(c);
      let matchesParent = true;
      if (parentFilter === 'root') {
        matchesParent = !pId;
      } else if (parentFilter !== 'all') {
        matchesParent =
          c._id === parentFilter ||
          Boolean(
            c.ancestors?.some((ancestor) => {
              const ancestorId =
                typeof ancestor === 'object' ? ancestor._id : ancestor;
              return ancestorId === parentFilter;
            }),
          );
      }

      return matchesSearch && matchesParent;
    });
  }, [categoriesData, categorySearch, parentFilter]);

  const createMutation = useMutation({
    mutationFn: (payload: CategoryPayload) => categoriesService.create(payload),
    onSuccess: () => {
      toast.success('Đã tạo danh mục thành công!');
      setShowCreateModal(false);
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Tạo danh mục thất bại.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CategoryPayload }) =>
      categoriesService.update(id, payload),
    onSuccess: () => {
      toast.success('Đã cập nhật danh mục thành công!');
      setShowEditModal(false);
      setSelectedCategory(null);
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Cập nhật danh mục thất bại.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesService.remove(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa danh mục thành công!');
      setCategoryToDelete(null);
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Xóa danh mục thất bại.'));
    },
  });

  return {
    categoriesData,
    filteredCategories,
    categoryLoading: categoriesQuery.isLoading,
    categorySearch,
    setCategorySearch,
    parentFilter,
    setParentFilter,
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    selectedCategory,
    setSelectedCategory,
    categoryToDelete,
    setCategoryToDelete,
    createPending: createMutation.isPending,
    editPending: updateMutation.isPending,
    deletePending: deleteMutation.isPending,
    handleCreateCategory: (payload: CategoryPayload) => createMutation.mutateAsync(payload),
    handleEditCategory: (id: string, payload: CategoryPayload) =>
      updateMutation.mutateAsync({ id, payload }),
    confirmDeleteCategory: () => {
      if (categoryToDelete) deleteMutation.mutate(categoryToDelete._id);
    },
  };
}
