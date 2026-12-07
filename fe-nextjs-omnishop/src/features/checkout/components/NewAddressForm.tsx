'use client';

import { useState } from 'react';
import { VIETNAM_PROVINCES } from './checkout-utils';
import { Input as CustomInput } from '@/components/ui/input';
import type { Address } from '@/types/auth';

interface NewAddressFormProps {
  loading: boolean;
  onCancel: () => void;
  onSubmit: (newAddr: Address) => Promise<void>;
}

export default function NewAddressForm({ loading, onCancel, onSubmit }: NewAddressFormProps) {
  const [newProvince, setNewProvince] = useState('Hồ Chí Minh');
  const [newDistrict, setNewDistrict] = useState('');
  const [newWard, setNewWard] = useState('');
  const [newStreetAddress, setNewStreetAddress] = useState('');
  const [newIsDefault, setNewIsDefault] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      province: newProvince,
      district: newDistrict,
      ward: newWard,
      streetAddress: newStreetAddress,
      isDefault: newIsDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} className='bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-3.5'>
      <h4 className='text-[10px] font-black text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-2'>
        Nhập địa chỉ mới
      </h4>
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
        <div className='space-y-1'>
          <label className='text-[8px] font-black text-slate-500 uppercase tracking-wider block'>
            Tỉnh/Thành phố *
          </label>
          <select
            value={newProvince}
            onChange={(e) => setNewProvince(e.target.value)}
            className='w-full h-9.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white px-2 focus:border-slate-800 focus:outline-none transition-colors cursor-pointer'
          >
            {VIETNAM_PROVINCES.map((prov) => (
              <option key={prov.name} value={prov.name}>
                {prov.name}
              </option>
            ))}
          </select>
        </div>
        <div className='space-y-1'>
          <label className='text-[8px] font-black text-slate-500 uppercase tracking-wider block'>
            Quận/Huyện *
          </label>
          <CustomInput
            value={newDistrict}
            onChange={(e) => setNewDistrict(e.target.value)}
            placeholder='Ví dụ: Quận 1'
            className='text-xs h-9.5 rounded-lg'
            required
          />
        </div>
        <div className='space-y-1'>
          <label className='text-[8px] font-black text-slate-500 uppercase tracking-wider block'>
            Phường/Xã *
          </label>
          <CustomInput
            value={newWard}
            onChange={(e) => setNewWard(e.target.value)}
            placeholder='Ví dụ: Phường Bến Nghé'
            className='text-xs h-9.5 rounded-lg'
            required
          />
        </div>
      </div>

      <div className='space-y-1'>
        <label className='text-[8px] font-black text-slate-500 uppercase tracking-wider block'>
          Địa chỉ cụ thể *
        </label>
        <CustomInput
          value={newStreetAddress}
          onChange={(e) => setNewStreetAddress(e.target.value)}
          placeholder='Số nhà, tên đường...'
          className='text-xs h-9.5 rounded-lg'
          required
        />
      </div>

      <div className='flex items-center gap-2 pt-0.5'>
        <input
          type='checkbox'
          id='newIsDefaultCheckout'
          checked={newIsDefault}
          onChange={(e) => setNewIsDefault(e.target.checked)}
          className='h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer'
        />
        <label htmlFor='newIsDefaultCheckout' className='text-[9px] font-bold text-slate-600 select-none cursor-pointer'>
          Đặt địa chỉ này làm mặc định trong hồ sơ
        </label>
      </div>

      <div className='flex items-center justify-end gap-2 pt-2 border-t border-slate-200/50'>
        <button
          type='button'
          onClick={onCancel}
          className='text-[9px] font-bold text-slate-500 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg cursor-pointer'
        >
          Hủy bỏ
        </button>
        <button
          type='submit'
          disabled={loading}
          className='bg-primary hover:bg-red-700 text-white text-[9px] font-bold border-none rounded-lg shadow-sm px-3.5 py-1.5 cursor-pointer disabled:opacity-50'
        >
          {loading ? 'Đang lưu...' : 'Lưu & Áp dụng'}
        </button>
      </div>
    </form>
  );
}
