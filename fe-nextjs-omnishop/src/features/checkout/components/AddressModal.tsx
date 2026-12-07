'use client';

import { useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import type { Address, User } from '@/types/auth';
import NewAddressForm from './NewAddressForm';

interface AddressModalProps {
  showAddressModal: boolean;
  setShowAddressModal: (show: boolean) => void;
  profile: User | null;
  setProfile: (profile: User) => void;
  setProvince: (prov: string) => void;
  setDistrict: (dist: string) => void;
  setWard: (wrd: string) => void;
  setStreetAddress: (addr: string) => void;
  setAlert: (alert: { type: 'success' | 'error'; message: string } | null) => void;
}

export default function AddressModal({
  showAddressModal,
  setShowAddressModal,
  profile,
  setProfile,
  setProvince,
  setDistrict,
  setWard,
  setStreetAddress,
  setAlert,
}: AddressModalProps) {
  const [showNewForm, setShowNewForm] = useState(false);
  const [addressActionLoading, setAddressActionLoading] = useState(false);

  if (!showAddressModal || !profile) return null;

  const addressList: Address[] = Array.isArray(profile.address) ? profile.address : [];

  const handleSetDefaultAddress = async (idxToDefault: number) => {
    setAddressActionLoading(true);
    try {
      const addresses = addressList.map((addr, idx) => ({
        ...addr,
        isDefault: idx === idxToDefault,
      }));
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, phone: profile.phone, address: addresses }),
      });
      const data = await res.json();
      if (data.success) {
        setAlert({ type: 'success', message: 'Thiết lập địa chỉ mặc định mới thành công!' });
        setProfile(data.data);
      } else {
        setAlert({ type: 'error', message: data.message || 'Không thể thiết lập địa chỉ mặc định' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối máy chủ' });
    } finally {
      setAddressActionLoading(false);
    }
  };

  const handleAddAddress = async (newAddrInput: Address) => {
    if (!newAddrInput.district.trim() || !newAddrInput.ward.trim() || !newAddrInput.streetAddress.trim()) {
      setAlert({ type: 'error', message: 'Vui lòng nhập đầy đủ các thông tin địa chỉ mới!' });
      return;
    }

    setAddressActionLoading(true);
    try {
      const newAddr: Address = {
        ...newAddrInput,
        isDefault: Boolean(newAddrInput.isDefault || addressList.length === 0),
      };

      const currentAddresses = (newAddr.isDefault
        ? addressList.map((addr) => ({ ...addr, isDefault: false }))
        : [...addressList]
      ).concat(newAddr);

      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, phone: profile.phone, address: currentAddresses }),
      });
      const data = await res.json();
      if (data.success) {
        setAlert({ type: 'success', message: 'Thêm và áp dụng địa chỉ mới thành công!' });
        setProfile(data.data);
        setProvince(newAddr.province);
        setDistrict(newAddr.district);
        setWard(newAddr.ward);
        setStreetAddress(newAddr.streetAddress);
        setShowNewForm(false);
        setShowAddressModal(false);
      } else {
        setAlert({ type: 'error', message: data.message || 'Lỗi khi thêm địa chỉ' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối máy chủ' });
    } finally {
      setAddressActionLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs animate-in fade-in duration-200'>
      <div className='bg-white rounded-2xl p-6 max-w-lg w-full mx-4 shadow-xl border border-slate-100 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200'>
        <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-4 flex-shrink-0'>
          <h3 className='text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-1.5'>
            <MapPin size={16} className='text-primary' />
            Sổ địa chỉ của tôi
          </h3>
          <button
            onClick={() => setShowAddressModal(false)}
            className='text-slate-400 hover:text-slate-600 text-lg font-bold p-1 bg-transparent border-none cursor-pointer'
          >
            ×
          </button>
        </div>

        <div className='flex-1 overflow-y-auto pr-1 space-y-4'>
          {showNewForm ? (
            <NewAddressForm
              loading={addressActionLoading}
              onCancel={() => setShowNewForm(false)}
              onSubmit={handleAddAddress}
            />
          ) : (
            <div className='flex justify-end mb-2'>
              <button
                onClick={() => setShowNewForm(true)}
                className='bg-slate-900 hover:bg-slate-800 text-white text-[9px] font-bold px-3 py-1.5 rounded-lg border-none cursor-pointer flex items-center gap-1'
              >
                <Plus size={10} />
                Thêm địa chỉ mới
              </button>
            </div>
          )}

          <div className='space-y-3.5 max-h-[45vh] overflow-y-auto pr-1'>
            {addressList.length === 0 ? (
              <div className='text-center py-8 text-[10px] text-slate-400 font-semibold'>
                Chưa có địa chỉ nào được lưu trong sổ địa chỉ.
              </div>
            ) : (
              addressList.map((addr, idx) => (
                <div
                  key={addr._id || idx}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-150 ${
                    addr.isDefault ? 'border-red-200 bg-red-50/10' : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className='space-y-1.5 flex-1'>
                    <div className='flex items-center gap-1.5 flex-wrap'>
                      <span className='text-[8px] font-black text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded'>
                        Địa chỉ #{idx + 1}
                      </span>
                      {addr.isDefault && (
                        <span className='text-[8px] font-black text-primary bg-red-50 border border-red-100 px-1.5 py-0.2 rounded uppercase tracking-wider'>
                          Mặc định
                        </span>
                      )}
                    </div>
                    <p className='text-xs font-bold text-slate-700 leading-normal'>
                      {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                    </p>
                  </div>

                  <div className='flex items-center gap-2 self-end sm:self-center shrink-0'>
                    {!addr.isDefault && (
                      <button
                        onClick={() => handleSetDefaultAddress(idx)}
                        disabled={addressActionLoading}
                        className='text-[8px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 px-2 py-1.2 rounded border-none cursor-pointer transition-colors disabled:opacity-50'
                      >
                        Đặt mặc định
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setProvince(addr.province);
                        setDistrict(addr.district);
                        setWard(addr.ward);
                        setStreetAddress(addr.streetAddress);
                        setShowAddressModal(false);
                        setAlert({ type: 'success', message: 'Đã áp dụng địa chỉ!' });
                      }}
                      className='text-[8px] font-black text-white bg-primary hover:bg-red-700 px-2.5 py-1.5 rounded border-none cursor-pointer transition-all hover:scale-102 active:scale-98'
                    >
                      Giao đến đây
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
