import { VoucherFilters } from './components/VoucherFilters';
import { VoucherHeader } from './components/VoucherHeader';
import { VoucherTable } from './components/VoucherTable';
import { useVoucher } from './hooks/useVoucher';
import { CreateVoucherModal } from './modals/CreateVoucherModal';
import { DeleteVoucherModal } from './modals/DeleteVoucherModal';
import { EditVoucherModal } from './modals/EditVoucherModal';

export function VouchersPage() {
  const {
    vouchers,
    totalCount,
    isLoading,
    isError,
    refetch,
    filterTab,
    setFilterTab,
    search,
    setSearch,
    createOpen,
    setCreateOpen,
    editingVoucher,
    setEditingVoucher,
    deletingVoucher,
    setDeletingVoucher,
    createVoucher,
    isCreating,
    updateVoucher,
    isUpdating,
    deleteVoucher,
    isDeleting,
  } = useVoucher();

  return (
    <div className="space-y-6">
      <VoucherHeader onAddVoucher={() => setCreateOpen(true)} />

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        <VoucherFilters
          filterTab={filterTab}
          setFilterTab={setFilterTab}
          search={search}
          setSearch={setSearch}
          filteredCount={vouchers.length}
          totalCount={totalCount}
        />

        <VoucherTable
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          vouchers={vouchers}
          onEdit={setEditingVoucher}
          onDelete={setDeletingVoucher}
        />
      </div>

      <CreateVoucherModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={createVoucher}
        isPending={isCreating}
      />

      <EditVoucherModal
        voucher={editingVoucher}
        onClose={() => setEditingVoucher(null)}
        onSubmit={(id, values) => updateVoucher({ id, values })}
        isPending={isUpdating}
      />

      <DeleteVoucherModal
        voucher={deletingVoucher}
        onClose={() => setDeletingVoucher(null)}
        onConfirm={deleteVoucher}
        isPending={isDeleting}
      />
    </div>
  );
}
