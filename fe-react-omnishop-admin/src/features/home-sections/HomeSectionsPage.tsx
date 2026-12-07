import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Edit, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { categoriesService } from '@/features/categories/categories.service';
import { useHomeSections } from './hooks/useHomeSections';
import type { HomeSection, HomeSectionPayload } from './home-sections.types';
import { HomeSectionFormModal } from './modals/HomeSectionFormModal';

export function HomeSectionsPage() {
  const {
    sections,
    isLoading,
    createMutation,
    updateMutation,
    reorderMutation,
    deleteMutation,
  } = useHomeSections();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: categoriesService.getAll,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HomeSection | null>(null);

  const handleOpenCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (section: HomeSection) => {
    setEditing(section);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: HomeSectionPayload) => {
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing._id, payload });
        toast.success('Đã cập nhật block trang chủ');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Đã thêm block trang chủ');
      }
      setModalOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Thao tác thất bại');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success('Đã xóa block trang chủ');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa block');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const reordered = [...sections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const items = reordered.map((sec, idx) => ({ id: sec._id, order: idx }));
    try {
      await reorderMutation.mutateAsync(items);
      toast.success('Đã cập nhật thứ tự hiển thị');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Lỗi sắp xếp');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
            Quản lý Block Trang chủ
          </h1>
          <p className="text-sm text-slate-500">
            Cấu hình thứ tự, danh mục, thương hiệu và màu chủ đề cho từng block sản phẩm trang chủ.
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="flex items-center gap-2 cursor-pointer">
          <Plus size={16} />
          Thêm Block
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {sections.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Chưa có block trang chủ nào. Nhấn &quot;Thêm Block&quot; để khởi tạo.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {sections.map((sec, idx) => {
                const categoryName =
                  typeof sec.category === 'object' && sec.category
                    ? sec.category.name
                    : 'Tất cả danh mục';

                return (
                  <div
                    key={sec._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="mt-1 h-4 w-4 rounded-full shrink-0 border"
                        style={{ backgroundColor: sec.themeColor || '#be1e2d' }}
                        title={sec.themeColor}
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {sec.title}
                          </span>
                          <Badge variant={sec.isActive ? 'default' : 'secondary'}>
                            {sec.isActive ? 'Đang bật' : 'Đang ẩn'}
                          </Badge>
                          <Badge variant="outline">{categoryName}</Badge>
                          <span className="text-xs text-slate-500">
                            Tối đa {sec.limit} SP
                          </span>
                        </div>
                        {sec.brandFilter && sec.brandFilter.length > 0 && (
                          <p className="text-xs text-slate-500 mt-1">
                            Thương hiệu: {sec.brandFilter.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={idx === 0 || reorderMutation.isPending}
                        onClick={() => void handleMove(idx, -1)}
                        aria-label="Lên"
                      >
                        <ArrowUp size={15} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={
                          idx === sections.length - 1 || reorderMutation.isPending
                        }
                        onClick={() => void handleMove(idx, 1)}
                        aria-label="Xuống"
                      >
                        <ArrowDown size={15} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => handleOpenEdit(sec)}
                        aria-label="Sửa"
                      >
                        <Edit size={15} />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="text-red-500 hover:text-red-600"
                        onClick={() => void handleDelete(sec._id)}
                        aria-label="Xóa"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <HomeSectionFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editingSection={editing}
        categories={categories}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
