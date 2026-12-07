import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { updateProfile } from '../actions/info-actions';
import type { Address, User } from '@/types/auth';

type AlertState = { type: 'success' | 'error'; message: string } | null;

interface UseProfileAddressesParams {
  user: User | null;
  setUser: Dispatch<SetStateAction<User | null>>;
  setAlert: Dispatch<SetStateAction<AlertState>>;
}

export function useProfileAddresses({ user, setUser, setAlert }: UseProfileAddressesParams) {
  const [showAddAddressForm, setShowAddAddressForm] = useState(false);
  const [newProvince, setNewProvince] = useState('Hồ Chí Minh');
  const [newDistrict, setNewDistrict] = useState('');
  const [newWard, setNewWard] = useState('');
  const [newStreetAddress, setNewStreetAddress] = useState('');
  const [newIsDefault, setNewIsDefault] = useState(false);
  const [addressActionLoading, setAddressActionLoading] = useState(false);
  const [deleteConfirmIdx, setDeleteConfirmIdx] = useState<number | null>(null);

  const getAddressList = (): Address[] => {
    return Array.isArray(user?.address) ? user.address : [];
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!newDistrict.trim() || !newWard.trim() || !newStreetAddress.trim()) {
      setAlert({ type: 'error', message: 'Vui lòng nhập đầy đủ các trường địa chỉ!' });
      return;
    }

    setAddressActionLoading(true);
    try {
      const existingAddresses = getAddressList();
      const newAddrItem: Address = {
        province: newProvince,
        district: newDistrict,
        ward: newWard,
        streetAddress: newStreetAddress,
        isDefault: newIsDefault || existingAddresses.length === 0,
      };

      let currentAddresses = [...existingAddresses];

      if (newAddrItem.isDefault) {
        currentAddresses = currentAddresses.map((addr) => ({
          ...addr,
          isDefault: false,
        }));
      }

      currentAddresses.push(newAddrItem);

      const data = await updateProfile({
        name: user.name,
        phone: user.phone || '',
        address: currentAddresses,
      });

      if (data.success) {
        setAlert({ type: 'success', message: 'Thêm địa chỉ mới thành công!' });
        setUser(data.data);
        setNewProvince('Hồ Chí Minh');
        setNewDistrict('');
        setNewWard('');
        setNewStreetAddress('');
        setNewIsDefault(false);
        setShowAddAddressForm(false);
      } else {
        setAlert({ type: 'error', message: data.message || 'Có lỗi khi thêm địa chỉ' });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      setAlert({ type: 'error', message });
    } finally {
      setAddressActionLoading(false);
    }
  };

  const handleDeleteAddress = (indexToDelete: number) => {
    setDeleteConfirmIdx(indexToDelete);
  };

  const confirmDeleteAddress = async () => {
    if (!user || deleteConfirmIdx === null) return;

    setAddressActionLoading(true);
    try {
      const addresses = [...getAddressList()];
      const wasDefault = addresses[deleteConfirmIdx]?.isDefault;
      addresses.splice(deleteConfirmIdx, 1);

      if (wasDefault && addresses.length > 0) {
        addresses[0] = { ...addresses[0], isDefault: true };
      }

      const data = await updateProfile({
        name: user.name,
        phone: user.phone || '',
        address: addresses,
      });

      if (data.success) {
        setAlert({ type: 'success', message: 'Xóa địa chỉ thành công!' });
        setUser(data.data);
        setDeleteConfirmIdx(null);
      } else {
        setAlert({ type: 'error', message: data.message || 'Có lỗi khi xóa địa chỉ' });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      setAlert({ type: 'error', message });
    } finally {
      setAddressActionLoading(false);
    }
  };

  const handleSetDefaultAddress = async (indexToDefault: number) => {
    if (!user) return;
    setAddressActionLoading(true);
    try {
      const addresses = getAddressList().map((addr: Address, idx: number) => ({
        ...addr,
        isDefault: idx === indexToDefault,
      }));

      const data = await updateProfile({
        name: user.name,
        phone: user.phone || '',
        address: addresses,
      });

      if (data.success) {
        setAlert({ type: 'success', message: 'Đã thiết lập địa chỉ mặc định mới!' });
        setUser(data.data);
      } else {
        setAlert({ type: 'error', message: data.message || 'Không thể thiết lập địa chỉ mặc định' });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      setAlert({ type: 'error', message });
    } finally {
      setAddressActionLoading(false);
    }
  };

  return {
    showAddAddressForm,
    setShowAddAddressForm,
    newProvince,
    setNewProvince,
    newDistrict,
    setNewDistrict,
    newWard,
    setNewWard,
    newStreetAddress,
    setNewStreetAddress,
    newIsDefault,
    setNewIsDefault,
    addressActionLoading,
    deleteConfirmIdx,
    setDeleteConfirmIdx,
    handleAddAddress,
    handleDeleteAddress,
    confirmDeleteAddress,
    handleSetDefaultAddress,
  };
}
