import { useBlogs } from './hooks/useBlogs';
import { BlogHeader } from './components/BlogHeader';
import { BlogFilters } from './components/BlogFilters';
import { BlogTable } from './components/BlogTable';
import { CreateBlogModal } from './modals/CreateBlogModal';
import { EditBlogModal } from './modals/EditBlogModal';
import { DeleteBlogModal } from './modals/DeleteBlogModal';

export function BlogsPage() {
  const {
    blogsData,
    blogsPage,
    setBlogsPage,
    blogsTotalPages,
    blogsTotalCount,
    blogsCategoryFilter,
    setBlogsCategoryFilter,
    blogsSearch,
    setBlogsSearch,
    blogLoading,
    showCreateBlogModal,
    setShowCreateBlogModal,
    showEditBlogModal,
    setShowEditBlogModal,
    showDeleteBlogModal,
    setShowDeleteBlogModal,
    selectedBlog,
    setSelectedBlog,
    createBlogPending,
    editBlogPending,
    deleteBlogPending,
    createBlog,
    updateBlog,
    toggleBlogActive,
    confirmDeleteBlog,
  } = useBlogs();

  return (
    <div className="space-y-6">
      <BlogHeader onAddBlog={() => setShowCreateBlogModal(true)} />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <BlogFilters
          blogsCategoryFilter={blogsCategoryFilter}
          setBlogsCategoryFilter={setBlogsCategoryFilter}
          blogsSearch={blogsSearch}
          setBlogsSearch={setBlogsSearch}
          blogsTotalCount={blogsTotalCount}
        />

        <BlogTable
          blogLoading={blogLoading}
          blogsData={blogsData}
          blogsPage={blogsPage}
          blogsTotalPages={blogsTotalPages}
          blogsTotalCount={blogsTotalCount}
          setBlogsPage={setBlogsPage}
          onToggleActive={toggleBlogActive}
          onEdit={(blog) => {
            setSelectedBlog(blog);
            setShowEditBlogModal(true);
          }}
          onDelete={(blog) => {
            setSelectedBlog(blog);
            setShowDeleteBlogModal(true);
          }}
        />
      </div>

      <CreateBlogModal
        isOpen={showCreateBlogModal}
        onClose={() => setShowCreateBlogModal(false)}
        onSubmit={createBlog}
        createBlogPending={createBlogPending}
      />

      <EditBlogModal
        isOpen={showEditBlogModal}
        selectedBlog={selectedBlog}
        onClose={() => setShowEditBlogModal(false)}
        onSubmit={(id, payload) => updateBlog({ id, payload })}
        editBlogPending={editBlogPending}
      />

      <DeleteBlogModal
        isOpen={showDeleteBlogModal}
        selectedBlog={selectedBlog}
        onClose={() => setShowDeleteBlogModal(false)}
        onConfirm={confirmDeleteBlog}
        deletePending={deleteBlogPending}
      />
    </div>
  );
}
