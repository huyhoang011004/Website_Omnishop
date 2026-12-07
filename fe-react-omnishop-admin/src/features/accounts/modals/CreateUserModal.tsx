import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createAccountSchema, type CreateAccountFormValues } from '../accounts.schema';
import type { CreateAccountPayload } from '../accounts.types';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAccountPayload) => Promise<unknown>;
  pending: boolean;
}

export function CreateUserModal({
  isOpen,
  onClose,
  onSubmit,
  pending,
}: CreateUserModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAccountFormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      name: '',
      phone: '',
      role: 'user',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen, reset]);

  const handleFormSubmit = async (values: CreateAccountFormValues) => {
    try {
      await onSubmit(values);
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b border-slate-100 bg-slate-50 dark:bg-slate-950">
          <DialogTitle className="font-extrabold text-slate-900 dark:text-white text-base">
            Thêm tài khoản vận hành
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Họ và Tên</Label>
            <Input
              placeholder="Ví dụ: Nguyễn Văn Hoàng"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-500 uppercase">Số điện thoại</Label>
              <Input
                type="tel"
                placeholder="0987654321"
                className="py-5 rounded-xl border-slate-200 text-sm"
                {...register('phone')}
              />
              {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-500 uppercase">Vai trò</Label>
              <select
                className="w-full py-2.5 px-3 border border-slate-200 rounded-xl bg-white dark:bg-slate-900 text-sm focus:border-didongviet-red outline-none"
                {...register('role')}
              >
                <option value="user">Khách hàng</option>
                <option value="staff">Nhân viên</option>
                <option value="branch_manager">Quản lý chi nhánh</option>
                <option value="admin">Quản trị</option>
              </select>
              {errors.role && <p className="text-xs text-red-500">{errors.role.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Địa chỉ Email</Label>
            <Input
              type="email"
              placeholder="hoang@gmail.com"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Mật khẩu khởi tạo</Label>
            <Input
              type="password"
              placeholder="******"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-xs text-red-500">{errors.password.message}</p>
            )}
          </div>

          <p className="text-[10px] text-slate-400 italic bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-2.5">
            * Tài khoản do quản trị viên tạo sẽ được kích hoạt trực tiếp để sử dụng ngay.
          </p>

          <div className="pt-4 border-t border-slate-100 flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold"
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
            >
              {pending ? 'Đang xử lý...' : 'Xác nhận'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
