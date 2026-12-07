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
import type { Address, User, UserRole } from '@/types';
import { editAccountSchema, type EditAccountFormValues } from '../accounts.schema';
import type { UpdateAccountPayload } from '../accounts.types';

interface EditUserModalProps {
  isOpen: boolean;
  selectedUser: User | null;
  onClose: () => void;
  onSubmit: (id: string, payload: UpdateAccountPayload) => Promise<unknown>;
  pending: boolean;
}

function formatAddressToString(address: User['address']): string {
  if (!address) return '';
  if (typeof address === 'string') return address;

  const target: Address | undefined = Array.isArray(address)
    ? address.find((addr) => addr.isDefault) ?? address[0]
    : address;

  if (!target) return '';

  return [target.streetAddress, target.ward, target.district, target.province]
    .filter((part) => part && part.trim() !== '' && part.trim() !== 'Chưa cập nhật')
    .join(', ');
}

function normalizeRole(role: string): UserRole {
  if (
    role === 'admin' ||
    role === 'staff' ||
    role === 'branch_manager' ||
    role === 'user'
  ) {
    return role;
  }
  return 'user';
}

export function EditUserModal({
  isOpen,
  selectedUser,
  onClose,
  onSubmit,
  pending,
}: EditUserModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EditAccountFormValues>({
    resolver: zodResolver(editAccountSchema),
    defaultValues: {
      name: '',
      phone: '',
      role: 'user',
      email: '',
      address: '',
      isDeleted: false,
    },
  });

  useEffect(() => {
    if (isOpen && selectedUser) {
      reset({
        name: selectedUser.name,
        phone: selectedUser.phone ?? '',
        role: normalizeRole(selectedUser.role),
        email: selectedUser.email,
        address: formatAddressToString(selectedUser.address),
        isDeleted: Boolean(selectedUser.isDeleted),
      });
    }
  }, [isOpen, selectedUser, reset]);

  if (!selectedUser) return null;

  const isDeletedValue = watch('isDeleted');

  const handleFormSubmit = async (values: EditAccountFormValues) => {
    try {
      await onSubmit(selectedUser._id, values);
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden max-h-[90vh]">
        <DialogHeader className="p-6 border-b border-slate-100 bg-slate-50 dark:bg-slate-950">
          <DialogTitle className="font-extrabold text-slate-900 dark:text-white text-base">
            Sửa hồ sơ người dùng
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4 overflow-y-auto">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Họ và Tên</Label>
            <Input className="py-5 rounded-xl border-slate-200 text-sm" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-500 uppercase">Số điện thoại</Label>
              <Input className="py-5 rounded-xl border-slate-200 text-sm" {...register('phone')} />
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
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Địa chỉ Email</Label>
            <Input
              type="email"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">Địa chỉ cư trú</Label>
            <Input
              placeholder="Ví dụ: Quận 1, Tp. Hồ Chí Minh"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('address')}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">
              Trạng thái khóa tài khoản
            </Label>
            <select
              value={isDeletedValue ? 'true' : 'false'}
              onChange={(e) => setValue('isDeleted', e.target.value === 'true')}
              className="w-full py-2.5 px-3 border border-slate-200 rounded-xl bg-white dark:bg-slate-900 text-sm focus:border-didongviet-red outline-none"
            >
              <option value="false">Hoạt động bình thường</option>
              <option value="true">Tạm khóa (Soft-Deleted)</option>
            </select>
          </div>

          <div className="pt-4 border-t border-slate-100 flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
            >
              {pending ? 'Đang cập nhật...' : 'Lưu lại'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
