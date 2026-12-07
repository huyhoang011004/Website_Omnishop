import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useBranchScope } from '@/contexts/branch-scope';
import { branchesService } from '@/features/branches/branches.service';
import { categoriesService } from '@/features/categories/categories.service';
import type { CategoryTreeNode } from '@/features/categories/categories.types';
import { extractErrorMessage } from '@/lib/error-handler';
import { inventoryService } from '../inventory.service';
import type { InventoryProduct, SelectedInventoryTarget, StockFilterType } from '../inventory.types';

const INVENTORY_KEY = ['admin', 'inventory'] as const;

function findCategorySlugById(nodes: CategoryTreeNode[], id: string): string {
  for (const node of nodes) {
    if (node._id === id) return node.slug ?? '';
    if (node.children?.length) {
      const found = findCategorySlugById(node.children, id);
      if (found) return found;
    }
  }
  return '';
}

export function useInventory() {
  const queryClient = useQueryClient();
  const { activeBranchId, isBranchLocked } = useBranchScope();

  const [currentPage, setCurrentPage] = useState(1);
  const [receiptsPage, setReceiptsPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('');
  const [thresholdFilter, setThresholdFilter] = useState<number | undefined>(undefined);
  const [stockFilterType, setStockFilterType] = useState<StockFilterType>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [updateTarget, setUpdateTarget] = useState<SelectedInventoryTarget | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<SelectedInventoryTarget | null>(null);
  const [showReceiptsListModal, setShowReceiptsListModal] = useState(false);
  const [showThresholdEditModal, setShowThresholdEditModal] = useState(false);
  const [cancellingReceiptId, setCancellingReceiptId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const effectiveBranchFilter = isBranchLocked && activeBranchId ? activeBranchId : selectedBranchFilter;

  const thresholdQuery = useQuery({
    queryKey: ['admin', 'inventory', 'threshold'],
    queryFn: inventoryService.getThreshold,
    staleTime: 5 * 60 * 1000,
  });

  const currentThreshold = thresholdQuery.data ?? 5;
  const activeThreshold = thresholdFilter ?? currentThreshold;

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    queryFn: branchesService.getAll,
    staleTime: 5 * 60 * 1000,
  });

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: categoriesService.getAll,
    staleTime: 5 * 60 * 1000,
  });

  const categoriesData = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const branchesData = useMemo(() => branchesQuery.data ?? [], [branchesQuery.data]);

  const inventoryQuery = useQuery({
    queryKey: [
      ...INVENTORY_KEY,
      'list',
      {
        page: currentPage,
        search: debouncedSearch,
        branch: effectiveBranchFilter,
        stockFilterType,
        category: selectedCategoryFilter,
        threshold: stockFilterType === 'low-stock' ? activeThreshold : undefined,
      },
    ],
    queryFn: async () => {
      if (debouncedSearch) return inventoryService.searchProducts(debouncedSearch);
      if (effectiveBranchFilter) {
        return inventoryService.getProductsByBranch({
          branchId: effectiveBranchFilter,
          page: currentPage,
          limit: 10,
          category: selectedCategoryFilter,
          stockFilter: stockFilterType,
        });
      }
      if (stockFilterType === 'low-stock') {
        return inventoryService.getLowStockProducts({
          threshold: activeThreshold,
          page: currentPage,
          limit: 10,
          category: selectedCategoryFilter,
        });
      }
      if (stockFilterType === 'out-of-stock') {
        return inventoryService.getOutOfStockProducts({
          page: currentPage,
          limit: 10,
          category: selectedCategoryFilter,
        });
      }
      const slug = selectedCategoryFilter ? findCategorySlugById(categoriesData, selectedCategoryFilter) : '';
      return inventoryService.getAllProducts({ page: currentPage, limit: 10, categorySlug: slug || undefined });
    },
  });

  const receiptsQuery = useQuery({
    queryKey: [...INVENTORY_KEY, 'receipts', receiptsPage, effectiveBranchFilter],
    queryFn: () =>
      inventoryService.getStockReceipts({
        page: receiptsPage,
        limit: 8,
        branch: effectiveBranchFilter || undefined,
      }),
    enabled: showReceiptsListModal,
  });

  const updateStockMutation = useMutation({
    mutationFn: (newStock: number) => {
      if (!updateTarget) throw new Error('Thiếu thông tin sản phẩm');
      return inventoryService.updateStock({
        productId: updateTarget.product._id,
        variantIndex: updateTarget.variantIndex,
        branchId: updateTarget.branchId,
        newStock,
      });
    },
    onSuccess: (res) => {
      toast.success(res.message || 'Cập nhật tồn kho chi nhánh thành công!');
      setUpdateTarget(null);
      void queryClient.invalidateQueries({ queryKey: INVENTORY_KEY });
    },
    onError: (err) => toast.error(extractErrorMessage(err, 'Cập nhật thất bại.')),
  });

  const createReceiptMutation = useMutation({
    mutationFn: ({ quantity, notes }: { quantity: number; notes?: string }) => {
      if (!receiptTarget) throw new Error('Thiếu thông tin sản phẩm');
      return inventoryService.createStockReceipt({
        productId: receiptTarget.product._id,
        variantIndex: receiptTarget.variantIndex,
        branchId: receiptTarget.branchId,
        quantity,
        notes,
      });
    },
    onSuccess: (res) => {
      toast.success(res.message || 'Đã tạo phiếu nhập kho thành công!');
      setReceiptTarget(null);
      void queryClient.invalidateQueries({ queryKey: INVENTORY_KEY });
    },
    onError: (err) => toast.error(extractErrorMessage(err, 'Nhập kho thất bại.')),
  });

  const updateThresholdMutation = useMutation({
    mutationFn: (newThreshold: number) => inventoryService.updateThreshold(newThreshold),
    onSuccess: (_res, newThreshold) => {
      toast.success('Đã cập nhật ngưỡng cảnh báo tồn tối thiểu toàn hệ thống!');
      setThresholdFilter(newThreshold);
      setShowThresholdEditModal(false);
      void queryClient.invalidateQueries({ queryKey: INVENTORY_KEY });
    },
    onError: (err) => toast.error(extractErrorMessage(err, 'Cập nhật ngưỡng thất bại.')),
  });

  const cancelReceiptMutation = useMutation({
    mutationFn: (receiptId: string) => inventoryService.cancelStockReceipt(receiptId),
    onSuccess: () => {
      toast.success('Đã hủy phiếu nhập kho và hoàn lại số lượng tồn kho!');
      setCancellingReceiptId(null);
      void queryClient.invalidateQueries({ queryKey: INVENTORY_KEY });
    },
    onError: (err) => toast.error(extractErrorMessage(err, 'Không thể hủy phiếu nhập kho.')),
  });

  const handleFilterChange = <T,>(setter: (val: T) => void) => (val: T) => {
    setCurrentPage(1);
    setter(val);
  };

  return {
    inventoryLoading: inventoryQuery.isLoading,
    isError: inventoryQuery.isError,
    refetch: inventoryQuery.refetch,
    receiptsLoading: receiptsQuery.isLoading,
    productsData: inventoryQuery.data?.products ?? [],
    branchesData,
    categoriesData,
    receiptsData: receiptsQuery.data?.receipts ?? [],
    currentThreshold,
    thresholdFilter,
    setThresholdFilter: handleFilterChange(setThresholdFilter),
    stockFilterType,
    setStockFilterType: handleFilterChange(setStockFilterType),
    selectedCategoryFilter,
    setSelectedCategoryFilter: handleFilterChange(setSelectedCategoryFilter),
    currentPage,
    setCurrentPage,
    totalPages: inventoryQuery.data?.totalPages ?? 1,
    totalItems: inventoryQuery.data?.totalItems ?? 0,
    receiptsPage,
    setReceiptsPage,
    receiptsTotalPages: receiptsQuery.data?.totalPages ?? 1,
    receiptsTotalCount: receiptsQuery.data?.totalItems ?? 0,
    searchQuery,
    setSearchQuery: handleFilterChange(setSearchQuery),
    selectedBranchFilter: effectiveBranchFilter,
    setSelectedBranchFilter: handleFilterChange(setSelectedBranchFilter),
    isBranchLocked,
    updateTarget,
    setUpdateTarget,
    receiptTarget,
    setReceiptTarget,
    showReceiptsListModal,
    setShowReceiptsListModal,
    showThresholdEditModal,
    setShowThresholdEditModal,
    cancellingReceiptId,
    setCancellingReceiptId,
    isUpdatePending: updateStockMutation.isPending,
    isReceiptPending: createReceiptMutation.isPending,
    isThresholdPending: updateThresholdMutation.isPending,
    isCancelReceiptPending: cancelReceiptMutation.isPending,
    openUpdateStock: (product: InventoryProduct, variantIndex: number, branchId: string, currentStock: number) =>
      setUpdateTarget({ product, variantIndex, branchId, currentStock }),
    openCreateReceipt: (product: InventoryProduct, variantIndex: number, branchId: string) =>
      setReceiptTarget({ product, variantIndex, branchId, currentStock: 0 }),
    openReceiptsList: () => { setReceiptsPage(1); setShowReceiptsListModal(true); },
    submitUpdateStock: updateStockMutation.mutateAsync,
    submitCreateReceipt: (quantity: number, notes?: string) => createReceiptMutation.mutateAsync({ quantity, notes }),
    submitUpdateThreshold: updateThresholdMutation.mutateAsync,
    confirmCancelReceipt: cancelReceiptMutation.mutateAsync,
  };
}
