import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { changePassword } from '../actions/info-actions';

type AlertState = { type: 'success' | 'error'; message: string } | null;

export function useProfilePassword(setAlert: Dispatch<SetStateAction<AlertState>>) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      setAlert({ type: 'error', message: 'Vui lòng nhập đầy đủ các trường mật khẩu!' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: 'error', message: 'Mật khẩu mới và Xác nhận mật khẩu không trùng khớp!' });
      return;
    }
    if (newPassword.length < 6) {
      setAlert({ type: 'error', message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' });
      return;
    }

    setPasswordLoading(true);
    try {
      const data = await changePassword({ oldPassword, newPassword });
      if (data.success) {
        setAlert({ type: 'success', message: 'Đổi mật khẩu thành công!' });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setAlert({ type: 'error', message: data.message || 'Mật khẩu cũ không chính xác!' });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      setAlert({ type: 'error', message });
    } finally {
      setPasswordLoading(false);
    }
  };

  return {
    oldPassword,
    setOldPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    passwordLoading,
    showOldPassword,
    setShowOldPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    handleChangePassword,
  };
}
