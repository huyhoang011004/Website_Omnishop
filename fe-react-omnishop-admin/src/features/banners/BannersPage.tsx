import { Image as ImageIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BannerSectionGridComponent } from './components/BannerSectionGridComponent';
import { useBanner } from './hooks/useBanner';
import { BannerFormModal } from './modals/BannerFormModal';
import { DeleteBannerModal } from './modals/DeleteBannerModal';

export function BannersPage() {
  const {
    banners,
    isLoading,
    isError,
    refetch,
    formOpen,
    editingBanner,
    defaultPosition,
    openAdd,
    openEdit,
    closeForm,
    deletingBanner,
    setDeletingBanner,
    createBanner,
    isCreating,
    updateBanner,
    isUpdating,
    deleteBanner,
    isDeleting,
    uploadImage,
    isUploading,
  } = useBanner();

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <ImageIcon className="text-didongviet-red" size={24} />
            <span>Visual Banner Editor</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Quản lý trực quan các ảnh quảng cáo, banner các vị trí hiển thị trên
            trang chủ
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-14 text-center">
          <p className="text-sm font-semibold text-red-600 mb-3">
            Không thể tải danh sách banner.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="gap-2"
          >
            <RefreshCw size={14} />
            Thử lại
          </Button>
        </div>
      ) : (
        <BannerSectionGridComponent
          banners={banners}
          onAdd={openAdd}
          onEdit={openEdit}
          onDelete={setDeletingBanner}
        />
      )}

      <BannerFormModal
        isOpen={formOpen}
        editingBanner={editingBanner}
        defaultPosition={defaultPosition}
        onClose={closeForm}
        onCreate={createBanner}
        onUpdate={(id, values) => updateBanner({ id, values })}
        onUploadImage={uploadImage}
        isUploading={isUploading}
        isPending={isCreating || isUpdating}
      />

      <DeleteBannerModal
        banner={deletingBanner}
        onClose={() => setDeletingBanner(null)}
        onConfirm={deleteBanner}
        isPending={isDeleting}
      />
    </div>
  );
}
