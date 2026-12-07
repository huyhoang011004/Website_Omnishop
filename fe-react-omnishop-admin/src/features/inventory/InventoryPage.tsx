import { InventoryFilters } from './components/InventoryFilters';
import { InventoryHeader } from './components/InventoryHeader';
import { InventoryTableComponent } from './components/InventoryTableComponent';
import { useInventory } from './hooks/useInventory';
import { CancelReceiptConfirmModal } from './modals/CancelReceiptConfirmModal';
import { CreateReceiptModal } from './modals/CreateReceiptModal';
import { ReceiptsListModal } from './modals/ReceiptsListModal';
import { ThresholdEditModal } from './modals/ThresholdEditModal';
import { UpdateStockModal } from './modals/UpdateStockModal';

export function InventoryPage() {
  const inv = useInventory();

  return (
    <div className="space-y-6">
      <InventoryHeader
        currentThreshold={inv.currentThreshold}
        onOpenThresholdEdit={() => inv.setShowThresholdEditModal(true)}
        onOpenReceiptsList={inv.openReceiptsList}
      />

      <div className="border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
        <InventoryFilters
          searchQuery={inv.searchQuery}
          setSearchQuery={inv.setSearchQuery}
          selectedBranchFilter={inv.selectedBranchFilter}
          setSelectedBranchFilter={inv.setSelectedBranchFilter}
          isBranchLocked={inv.isBranchLocked}
          branches={inv.branchesData}
          thresholdFilter={inv.thresholdFilter}
          setThresholdFilter={inv.setThresholdFilter}
          currentThreshold={inv.currentThreshold}
          stockFilterType={inv.stockFilterType}
          setStockFilterType={inv.setStockFilterType}
          categories={inv.categoriesData}
          selectedCategoryFilter={inv.selectedCategoryFilter}
          setSelectedCategoryFilter={inv.setSelectedCategoryFilter}
        />

        <InventoryTableComponent
          products={inv.productsData}
          branches={inv.branchesData}
          currentThreshold={inv.currentThreshold}
          thresholdFilter={inv.thresholdFilter}
          loading={inv.inventoryLoading}
          isError={inv.isError}
          onRetry={() => void inv.refetch()}
          onOpenUpdateStock={inv.openUpdateStock}
          onOpenCreateReceipt={inv.openCreateReceipt}
          currentPage={inv.currentPage}
          totalPages={inv.totalPages}
          totalItems={inv.totalItems}
          onPageChange={inv.setCurrentPage}
          selectedBranchFilter={inv.selectedBranchFilter}
        />
      </div>

      <UpdateStockModal
        target={inv.updateTarget}
        onClose={() => inv.setUpdateTarget(null)}
        branches={inv.branchesData}
        isPending={inv.isUpdatePending}
        onSubmit={inv.submitUpdateStock}
      />

      <CreateReceiptModal
        target={inv.receiptTarget}
        onClose={() => inv.setReceiptTarget(null)}
        branches={inv.branchesData}
        isPending={inv.isReceiptPending}
        onSubmit={inv.submitCreateReceipt}
      />

      <ReceiptsListModal
        isOpen={inv.showReceiptsListModal}
        onClose={() => inv.setShowReceiptsListModal(false)}
        receipts={inv.receiptsData}
        loading={inv.receiptsLoading}
        currentPage={inv.receiptsPage}
        totalPages={inv.receiptsTotalPages}
        totalCount={inv.receiptsTotalCount}
        onPageChange={inv.setReceiptsPage}
        onRequestCancelReceipt={inv.setCancellingReceiptId}
      />

      <CancelReceiptConfirmModal
        receiptId={inv.cancellingReceiptId}
        onClose={() => inv.setCancellingReceiptId(null)}
        onConfirm={inv.confirmCancelReceipt}
        isPending={inv.isCancelReceiptPending}
      />

      <ThresholdEditModal
        isOpen={inv.showThresholdEditModal}
        onClose={() => inv.setShowThresholdEditModal(false)}
        currentThreshold={inv.currentThreshold}
        isPending={inv.isThresholdPending}
        onSubmit={inv.submitUpdateThreshold}
      />
    </div>
  );
}
