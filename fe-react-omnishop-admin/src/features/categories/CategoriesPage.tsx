import { CategoryFilters } from './components/CategoryFilters';
import { CategoryHeader } from './components/CategoryHeader';
import { CategoryTable } from './components/CategoryTable';
import { useCategories } from './hooks/useCategories';
import { CreateCategoryModal } from './modals/CreateCategoryModal';
import { DeleteCategoryModal } from './modals/DeleteCategoryModal';
import { EditCategoryModal } from './modals/EditCategoryModal';

export function CategoriesPage() {
  const {
    categoriesData,
    filteredCategories,
    categoryLoading,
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
    createPending,
    editPending,
    deletePending,
    handleCreateCategory,
    handleEditCategory,
    confirmDeleteCategory,
  } = useCategories();

  return (
    <div className="space-y-6">
      <CategoryHeader onAddCategory={() => setShowCreateModal(true)} />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <CategoryFilters
          categoriesData={categoriesData}
          parentFilter={parentFilter}
          setParentFilter={setParentFilter}
          categorySearch={categorySearch}
          setCategorySearch={setCategorySearch}
          filteredCount={filteredCategories.length}
          totalCount={categoriesData.length}
        />

        <CategoryTable
          categoryLoading={categoryLoading}
          categoriesData={filteredCategories}
          allCategories={categoriesData}
          onEdit={(category) => {
            setSelectedCategory(category);
            setShowEditModal(true);
          }}
          onDelete={(category) => setCategoryToDelete(category)}
        />
      </div>

      <CreateCategoryModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateCategory}
        pending={createPending}
        categoriesData={categoriesData}
      />

      <EditCategoryModal
        isOpen={showEditModal}
        selectedCategory={selectedCategory}
        onClose={() => {
          setShowEditModal(false);
          setSelectedCategory(null);
        }}
        onSubmit={handleEditCategory}
        pending={editPending}
        categoriesData={categoriesData}
      />

      <DeleteCategoryModal
        selectedCategory={categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
        pending={deletePending}
      />
    </div>
  );
}
