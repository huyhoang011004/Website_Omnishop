import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Branch } from '@/types';
import { branchFormSchema, type BranchFormValues } from '../branches.schema';
import type { BranchPayload } from '../branches.types';

interface EditBranchModalProps {
  isOpen: boolean;
  branch: Branch | null;
  onClose: () => void;
  onSubmit: (id: string, payload: BranchPayload) => Promise<unknown>;
  pending: boolean;
}

export function EditBranchModal({
  isOpen,
  branch,
  onClose,
  onSubmit,
  pending,
}: EditBranchModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: {
      name: '',
      address: '',
      phone: '',
      managerName: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (isOpen && branch) {
      reset({
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        managerName: branch.managerName ?? '',
        isActive: branch.isActive ?? true,
      });
    }
  }, [isOpen, branch, reset]);

  if (!branch) return null;

  const handleFormSubmit = async (values: BranchFormValues) => {
    try {
      await onSubmit(branch._id, {
        name: values.name,
        address: values.address,
        phone: values.phone,
        managerName: values.managerName || undefined,
        isActive: values.isActive,
      });
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-blue-500/5 to-indigo-600/5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-sm">
              <Building2 size={16} className="text-white" />
            </div>
            <div>
              <DialogTitle className="text-base font-black text-slate-800 dark:text-slate-100">
                Chỉnh sửa chi nhánh
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-0.5 truncate max-w-[240px]">
                {branch.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600 dark:text-slate-400">
              Tên chi nhánh *
            </Label>
            <Input
              className="rounded-xl border-slate-200 dark:border-slate-700 text-sm"
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600 dark:text-slate-400">
              Địa chỉ *
            </Label>
            <Input
              className="rounded-xl border-slate-200 dark:border-slate-700 text-sm"
              {...register('address')}
            />
            {errors.address && <p className="text-xs text-red-500">{errors.address.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Số điện thoại *
              </Label>
              <Input
                className="rounded-xl border-slate-200 dark:border-slate-700 text-sm"
                {...register('phone')}
              />
              {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Tên quản lý
              </Label>
              <Input
                className="rounded-xl border-slate-200 dark:border-slate-700 text-sm"
                {...register('managerName')}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
            <input
              type="checkbox"
              id="edit-branch-isActive"
              className="w-4 h-4 rounded accent-didongviet-red cursor-pointer"
              {...register('isActive')}
            />
            <label
              htmlFor="edit-branch-isActive"
              className="text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none"
            >
              Chi nhánh đang hoạt động
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-indigo-600 hover:to-blue-700 rounded-xl shadow-md cursor-pointer border-none"
            >
              {pending && <Loader2 size={14} className="animate-spin" />}
              {pending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
