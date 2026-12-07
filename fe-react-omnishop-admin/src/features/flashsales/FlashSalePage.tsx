import { Plus, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FlashSaleTableComponent } from './components/FlashSaleTableComponent';
import { useFlashSale } from './hooks/useFlashSale';
import { DeleteFlashSaleModal } from './modals/DeleteFlashSaleModal';
import { FlashSaleFormModal } from './modals/FlashSaleFormModal';

export function FlashSalePage() {
  const {
    flashSales,
    currentPage,
    totalPages,
    totalCount,
    isLoading,
    isError,
    refetch,
    setPage,
    formOpen,
    editingFlashSale,
    loadingDetailId,
    openCreate,
    openEdit,
    closeForm,
    deletingFlashSale,
    setDeletingFlashSale,
    createFlashSale,
    isCreating,
    updateFlashSale,
    isUpdating,
    deleteFlashSale,
    isDeleting,
    toggleStatus,
    isTogglingStatus,
  } = useFlashSale();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Zap className="text-didongviet-red fill-didongviet-red" size={24} />
            <span>Quản lý chiến dịch Flash Sale</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Thiết lập thời gian và cấu hình các sản phẩm giảm giá cực sốc trong ngày
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="bg-didongviet-red hover:bg-didongviet-dark-red text-white flex items-center gap-1.5 rounded-xl text-xs font-bold py-2.5 px-4 shadow-md transition-all border-none cursor-pointer"
        >
          <Plus size={16} />
          <span>Tạo Flash Sale mới</span>
        </Button>
      </div>

      <FlashSaleTableComponent
        flashSales={flashSales}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={setPage}
        onEdit={(id) => void openEdit(id)}
        onDelete={setDeletingFlashSale}
        onToggleStatus={toggleStatus}
        loadingDetailId={loadingDetailId}
        isTogglingStatus={isTogglingStatus}
      />

      <FlashSaleFormModal
        isOpen={formOpen}
        editingFlashSale={editingFlashSale}
        onClose={closeForm}
        onCreate={createFlashSale}
        onUpdate={(id, values) => updateFlashSale({ id, values })}
        isPending={isCreating || isUpdating}
      />

      <DeleteFlashSaleModal
        flashSale={deletingFlashSale}
        onClose={() => setDeletingFlashSale(null)}
        onConfirm={deleteFlashSale}
        isPending={isDeleting}
      />
    </div>
  );
}
