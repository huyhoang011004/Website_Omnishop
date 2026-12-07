import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProductHeaderProps {
  onAddClick: () => void;
}

export function ProductHeader({ onAddClick }: ProductHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/50 pb-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight dark:text-white">
          Quản lý Sản phẩm
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Quản lý danh mục sản phẩm, giá bán, biến thể và tồn kho theo chi nhánh.
        </p>
      </div>
      <Button
        type="button"
        onClick={onAddClick}
        className="bg-didongviet-red hover:bg-red-700 text-white rounded-xl font-bold text-xs px-4 py-5 shadow-md cursor-pointer"
      >
        <Plus size={16} className="mr-1.5" />
        Thêm sản phẩm mới
      </Button>
    </div>
  );
}
