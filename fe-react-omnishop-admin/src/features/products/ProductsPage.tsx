import { useAdminAuthStore } from '@/features/auth/auth.store';
import { ProductFilters } from './components/ProductFilters';
import { ProductHeader } from './components/ProductHeader';
import { ProductTableComponent } from './components/ProductTableComponent';
import { useProductList } from './hooks/useProductList';
import { CreateProductModal } from './modals/CreateProductModal';
import { DeleteProductModal } from './modals/DeleteProductModal';
import { EditProductModal } from './modals/EditProductModal';

export function ProductsPage() {
  const user = useAdminAuthStore((state) => state.user);
  const {
    products,
    currentPage,
    totalPages,
    totalProducts,
    isLoading,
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
    toggleStatus,
    deleteProduct,
    isDeleting,
    createProduct,
    isCreating,
    updateProduct,
    isUpdating,
  } = useProductList();

  return (
    <div className="space-y-6 relative">
      <ProductHeader onAddClick={() => setCreateOpen(true)} />

      <div className="border border-slate-200/50 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
        <ProductFilters
          searchQuery={search}
          onSearchChange={setSearch}
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onCategorySelect={setSelectedCategoryId}
          branches={branches}
          selectedBranchId={selectedBranchId}
          onBranchSelect={setSelectedBranchId}
        />

        <ProductTableComponent
          products={products}
          loading={isLoading}
          currentPage={currentPage}
          totalPages={totalPages}
          totalProducts={totalProducts}
          onPageChange={setPage}
          onToggleStatus={toggleStatus}
          onEditClick={setEditingProduct}
          onDeleteClick={setDeletingProduct}
          currentUserRole={user?.role}
          selectedBranchId={selectedBranchId}
          branches={branches}
        />
      </div>

      <CreateProductModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={createProduct}
        categories={categories}
        branches={branches}
        isPending={isCreating}
      />

      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSubmit={updateProduct}
        categories={categories}
        branches={branches}
        isPending={isUpdating}
      />

      <DeleteProductModal
        product={deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onConfirm={deleteProduct}
        isPending={isDeleting}
      />
    </div>
  );
}
