import { useState } from 'react';
import type { Address, User } from '@/types/auth';

export function useCheckoutAddress() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('Hồ Chí Minh');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [showAddressModal, setShowAddressModal] = useState(false);

  const hydrateAddressFromUser = (user: User) => {
    setFullName(user.name || '');
    setPhone(user.phone || '');
    const addrList = Array.isArray(user.address) ? (user.address as Address[]) : [];
    const defaultAddress = addrList.find((a) => a.isDefault) || addrList[0];
    if (defaultAddress) {
      setProvince(defaultAddress.province || 'Hồ Chí Minh');
      setDistrict(defaultAddress.district || '');
      setWard(defaultAddress.ward || '');
      setStreetAddress(defaultAddress.streetAddress || '');
    }
  };

  return {
    fullName,
    setFullName,
    phone,
    setPhone,
    province,
    setProvince,
    district,
    setDistrict,
    ward,
    setWard,
    streetAddress,
    setStreetAddress,
    showAddressModal,
    setShowAddressModal,
    hydrateAddressFromUser,
  };
}
