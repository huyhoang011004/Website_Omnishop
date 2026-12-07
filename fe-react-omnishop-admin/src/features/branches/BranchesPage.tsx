import { BranchFilters } from './components/BranchFilters';
import { BranchHeader } from './components/BranchHeader';
import { BranchTable } from './components/BranchTable';
import { useBranches } from './hooks/useBranches';
import { CreateBranchModal } from './modals/CreateBranchModal';
import { DeleteBranchModal } from './modals/DeleteBranchModal';
import { EditBranchModal } from './modals/EditBranchModal';

export function BranchesPage() {
  const {
    branchesData,
    filteredBranches,
    branchLoading,
    branchSearch,
    setBranchSearch,
    branchFilter,
    setBranchFilter,
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    selectedBranch,
    setSelectedBranch,
    branchToDelete,
    setBranchToDelete,
    createPending,
    editPending,
    deletePending,
    handleCreateBranch,
    handleEditBranch,
    confirmDeleteBranch,
  } = useBranches();

  return (
    <div className="space-y-6">
      <BranchHeader onAddClick={() => setShowCreateModal(true)} />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <BranchFilters
          branchSearch={branchSearch}
          setBranchSearch={setBranchSearch}
          branchFilter={branchFilter}
          setBranchFilter={setBranchFilter}
          filteredCount={filteredBranches.length}
          totalCount={branchesData.length}
        />

        <BranchTable
          branches={filteredBranches}
          loading={branchLoading}
          onEdit={(branch) => {
            setSelectedBranch(branch);
            setShowEditModal(true);
          }}
          onDelete={(branch) => setBranchToDelete(branch)}
        />
      </div>

      <CreateBranchModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateBranch}
        pending={createPending}
      />

      <EditBranchModal
        isOpen={showEditModal}
        branch={selectedBranch}
        onClose={() => {
          setShowEditModal(false);
          setSelectedBranch(null);
        }}
        onSubmit={handleEditBranch}
        pending={editPending}
      />

      <DeleteBranchModal
        branchToDelete={branchToDelete}
        onClose={() => setBranchToDelete(null)}
        onConfirm={confirmDeleteBranch}
        pending={deletePending}
      />
    </div>
  );
}
