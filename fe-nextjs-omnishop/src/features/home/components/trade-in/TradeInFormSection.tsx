'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORE_LIST = [
  '79 Đồng Khởi, P. Bến Nghé, Quận 1, TP.HCM',
  '300 Lê Hồng Phong, P.1, Quận 10, TP.HCM',
  '324 Huỳnh Tấn Phát, P. Tân Thuận Tây, Quận 7, TP.HCM',
  '385 Quang Trung, P.10, Q. Gò Vấp, TP.HCM',
  '116 Thái Hà, P. Trung Liệt, Q. Đống Đa, Hà Nội',
  '24B Nguyễn Trãi, P. Thanh Xuân Trung, Q. Thanh Xuân, Hà Nội',
  '16 Nguyễn Văn Linh, P. Nam Dương, Q. Hải Châu, Đà Nẵng',
];

export default function TradeInFormSection() {
  const [gender, setGender] = useState('Anh');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [deviceCondition, setDeviceCondition] = useState('');
  const [targetDevice, setTargetDevice] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [agreePolicy, setAgreePolicy] = useState(true);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const tempErrors: Record<string, string> = {};
    if (!fullName.trim()) tempErrors.fullName = 'Vui lòng nhập họ tên (*)';
    if (!phoneNumber.trim()) {
      tempErrors.phoneNumber = 'Vui lòng nhập số điện thoại (*)';
    } else if (!/^[0-9]{10,11}$/.test(phoneNumber.trim())) {
      tempErrors.phoneNumber = 'Số điện thoại không hợp lệ (yêu cầu 10-11 chữ số)';
    }
    if (!deviceModel.trim()) tempErrors.deviceModel = 'Vui lòng nhập mẫu máy bạn cần thu (*)';
    if (!deviceCondition.trim()) {
      tempErrors.deviceCondition = 'Mô tả ngắn về ngoại hình và tình trạng thiết bị (*)';
    }
    if (!storeAddress) tempErrors.storeAddress = 'Vui lòng chọn cửa hàng định giá gần nhất (*)';
    if (!agreePolicy) tempErrors.agreePolicy = 'Bạn cần đồng ý cho OS thu thập thông tin';

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setFormSubmitted(true);
    setFullName('');
    setPhoneNumber('');
    setDeviceModel('');
    setDeviceCondition('');
    setTargetDevice('');
    setStoreAddress('');
    setErrors({});
  };

  return (
    <div className='max-w-2xl mx-auto bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden mt-12'>
      <div className='absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />

      <div className='text-center space-y-2 mb-6 relative z-10'>
        <h2 className='text-base sm:text-lg font-black text-slate-800 uppercase tracking-tight'>
          Bạn không tìm thấy sản phẩm cần định giá?
        </h2>
        <p className='text-[11px] font-bold text-slate-400'>
          Để lại thông tin để OmniShop tư vấn thêm bạn nhé
        </p>
        <div className='h-0.5 w-16 bg-primary mx-auto rounded-full mt-2' />
      </div>

      {formSubmitted ? (
        <div className='bg-green-50 border border-green-200 rounded-2xl p-6 text-center space-y-3 relative z-10 animate-fade-in'>
          <div className='h-12 w-12 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md'>
            <Check size={24} />
          </div>
          <h3 className='font-bold text-green-800 text-xs sm:text-sm'>
            Gửi yêu cầu định giá thành công!
          </h3>
          <p className='text-[10px] text-green-600 font-semibold max-w-sm mx-auto leading-relaxed'>
            Cảm ơn bạn đã quan tâm. Đội ngũ kỹ thuật viên của OmniShop sẽ liên hệ tư vấn và thẩm định máy cũ cho bạn trong vòng 15 phút.
          </p>
          <Button
            onClick={() => setFormSubmitted(false)}
            className='bg-green-600 hover:bg-green-700 text-white rounded-xl text-[10px] font-bold py-2 px-5 cursor-pointer mt-2 shadow-xs'
          >
            Gửi yêu cầu khác
          </Button>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className='space-y-4 relative z-10'>
          <div className='flex items-center gap-6 pb-1'>
            <span className='text-[10px] font-black uppercase text-slate-400 tracking-wider'>
              Danh xưng:
            </span>
            <div className='flex items-center gap-4'>
              {['Anh', 'Chị'].map((g) => (
                <label
                  key={g}
                  onClick={() => setGender(g)}
                  className='flex items-center gap-2 cursor-pointer group text-[11px] font-bold text-slate-700'
                >
                  <div
                    className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                      gender === g
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-slate-300 group-hover:border-slate-400 bg-white'
                    }`}
                  >
                    {gender === g && <div className='h-2 w-2 rounded-full bg-primary' />}
                  </div>
                  <span>{g}</span>
                </label>
              ))}
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='space-y-1'>
              <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
                Họ tên (*)
              </label>
              <input
                type='text'
                placeholder='Vui lòng nhập họ tên (*)'
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full bg-slate-50 border rounded-xl py-2.5 px-3.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all ${
                  errors.fullName ? 'border-red-500 ring-1 ring-red-100' : 'border-slate-200'
                }`}
              />
              {errors.fullName && <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.fullName}</p>}
            </div>

            <div className='space-y-1'>
              <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
                Số điện thoại (*)
              </label>
              <input
                type='tel'
                placeholder='Vui lòng nhập số điện thoại (*)'
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className={`w-full bg-slate-50 border rounded-xl py-2.5 px-3.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all ${
                  errors.phoneNumber ? 'border-red-500 ring-1 ring-red-100' : 'border-slate-200'
                }`}
              />
              {errors.phoneNumber && (
                <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.phoneNumber}</p>
              )}
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='space-y-1'>
              <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
                Mẫu máy bạn cần thu (*)
              </label>
              <input
                type='text'
                placeholder='Vui lòng nhập mẫu máy bạn cần thu (*)'
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                className={`w-full bg-slate-50 border rounded-xl py-2.5 px-3.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all ${
                  errors.deviceModel ? 'border-red-500 ring-1 ring-red-100' : 'border-slate-200'
                }`}
              />
              {errors.deviceModel && (
                <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.deviceModel}</p>
              )}
            </div>

            <div className='space-y-1'>
              <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
                Sản phẩm bạn cần tư vấn lên đời (Nếu có)
              </label>
              <input
                type='text'
                placeholder='Ví dụ: iPhone 16 Pro Max 256GB'
                value={targetDevice}
                onChange={(e) => setTargetDevice(e.target.value)}
                className='w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all'
              />
            </div>
          </div>

          <div className='space-y-1'>
            <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
              Mô tả ngắn về ngoại hình và tình trạng thiết bị (*)
            </label>
            <textarea
              rows={3}
              placeholder='Mô tả ngắn về ngoại hình và tình trạng thiết bị (*). Ví dụ: Máy màu vàng cát, trầy nhẹ viền...'
              value={deviceCondition}
              onChange={(e) => setDeviceCondition(e.target.value)}
              className={`w-full bg-slate-50 border rounded-xl py-2.5 px-3.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all resize-none ${
                errors.deviceCondition ? 'border-red-500 ring-1 ring-red-100' : 'border-slate-200'
              }`}
            />
            {errors.deviceCondition && (
              <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.deviceCondition}</p>
            )}
          </div>

          <div className='space-y-1'>
            <label className='text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block'>
              Chọn cửa hàng định giá gần nhất (*)
            </label>
            <div className='relative'>
              <select
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className={`w-full bg-slate-50 border rounded-xl py-2.5 px-3.5 pr-10 text-[11px] font-semibold text-slate-800 cursor-pointer appearance-none focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-primary transition-all ${
                  errors.storeAddress ? 'border-red-500 ring-1 ring-red-100' : 'border-slate-200'
                }`}
              >
                <option value=''>Chọn cửa hàng</option>
                {STORE_LIST.map((store, idx) => (
                  <option key={idx} value={store}>
                    {store}
                  </option>
                ))}
              </select>
              <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 text-[10px] font-bold'>
                ▼
              </div>
            </div>
            {errors.storeAddress && (
              <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.storeAddress}</p>
            )}
          </div>

          <div className='space-y-1 pt-1'>
            <label className='flex items-start gap-2.5 cursor-pointer group'>
              <input
                type='checkbox'
                checked={agreePolicy}
                onChange={(e) => setAgreePolicy(e.target.checked)}
                className='sr-only'
              />
              <div
                className={`h-4.5 w-4.5 rounded-md border flex items-center justify-center transition-all ${
                  agreePolicy
                    ? 'border-primary bg-primary text-white'
                    : 'border-slate-300 group-hover:border-slate-400 bg-white'
                }`}
              >
                {agreePolicy && <Check size={11} className='stroke-[3px]' />}
              </div>
              <span className='text-[10.5px] font-semibold text-slate-500 select-none'>
                Đồng ý cho OS thu thập thông tin
              </span>
            </label>
            {errors.agreePolicy && (
              <p className='text-[9px] font-bold text-red-500 animate-pulse'>{errors.agreePolicy}</p>
            )}
          </div>

          <div className='pt-2'>
            <Button
              type='submit'
              className='w-full bg-primary hover:bg-red-700 text-white rounded-xl py-3 px-6 text-xs font-black shadow-md cursor-pointer transition-colors uppercase tracking-wider h-11'
            >
              Gửi thông tin định giá
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
