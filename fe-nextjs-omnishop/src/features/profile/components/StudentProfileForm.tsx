'use client';

import React, { useRef, useState } from 'react';
import {
  Award,
  Upload,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  FileImage,
  School,
  CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StudentProfile, HSSVStatus } from '@/types/student';
import { resolveImageUrl } from '@/lib/utils';

interface StudentProfileFormProps {
  studentProfile: StudentProfile | null;
  status: HSSVStatus;
  onSubmit: (formData: FormData) => Promise<void>;
  pending: boolean;
}

export default function StudentProfileForm({
  studentProfile,
  status,
  onSubmit,
  pending,
}: StudentProfileFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [studentIdCard, setStudentIdCard] = useState(studentProfile?.studentIdCard || '');
  const [schoolName, setSchoolName] = useState(studentProfile?.schoolName || '');
  const [error, setError] = useState<string | null>(null);

  const [prevProfile, setPrevProfile] = useState(studentProfile);
  if (studentProfile !== prevProfile) {
    setPrevProfile(studentProfile);
    if (studentProfile) {
      setStudentIdCard(studentProfile.studentIdCard || '');
      setSchoolName(studentProfile.schoolName || '');
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh hợp lệ');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Kích thước ảnh tối đa 10MB');
      return;
    }

    setError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentIdCard.trim()) {
      setError('Vui lòng nhập mã số sinh viên');
      return;
    }
    if (!schoolName.trim()) {
      setError('Vui lòng nhập tên trường học');
      return;
    }

    setError(null);

    const formData = new FormData();
    if (selectedFile) {
      formData.append('studentCardImage', selectedFile);
    }
    formData.append('studentIdCard', studentIdCard.trim());
    formData.append('schoolName', schoolName.trim());

    await onSubmit(formData);
  };

  const imageUrl = previewUrl || resolveImageUrl(studentProfile?.studentCardImage);

  return (
    <form onSubmit={handleSubmit} className='space-y-4 mt-4'>
      {error && (
        <div className='bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2'>
          <AlertCircle size={14} className='text-red-500 flex-shrink-0' />
          <span className='text-[11px] font-semibold text-red-700'>{error}</span>
        </div>
      )}

      {status === 'Đang chờ' && (
        <div className='bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2'>
          <Clock size={16} className='text-amber-500 flex-shrink-0' />
          <p className='text-[11px] font-semibold text-amber-700'>
            Hồ sơ đang chờ xét duyệt. Bạn có thể cập nhật lại thông tin nếu cần.
          </p>
        </div>
      )}

      {status === 'Bị từ chối' && studentProfile?.rejectedReason && (
        <div className='bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2'>
          <XCircle size={16} className='text-red-500 flex-shrink-0 mt-0.5' />
          <div>
            <p className='text-[11px] font-bold text-red-700'>
              Hồ sơ bị từ chối: {studentProfile.rejectedReason}
            </p>
            <p className='text-[10px] text-red-600 mt-0.5'>
              Vui lòng cập nhật lại thông tin và gửi lại.
            </p>
          </div>
        </div>
      )}

      <div className='space-y-1.5'>
        <label className='text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1'>
          <FileImage size={11} />
          Ảnh chụp thẻ sinh viên (mặt trước)
        </label>
        <div
          onClick={() => fileInputRef.current?.click()}
          className='border-2 border-dashed border-slate-200 rounded-xl p-5 text-center cursor-pointer hover:border-purple-300 hover:bg-purple-50/30 transition-all'
        >
          {imageUrl ? (
            <div className='space-y-2'>
              <img
                src={imageUrl}
                alt='Thẻ sinh viên'
                className='max-h-[180px] mx-auto rounded-lg object-contain'
              />
              <p className='text-[10px] text-slate-400 font-medium'>
                {selectedFile ? 'Nhấp để chọn ảnh khác' : 'Ảnh hiện tại — nhấp để thay ảnh mới'}
              </p>
            </div>
          ) : (
            <div className='space-y-1.5'>
              <Upload size={28} className='mx-auto text-slate-300' />
              <p className='text-xs font-semibold text-slate-500'>
                Nhấp để chọn ảnh thẻ sinh viên
              </p>
              <p className='text-[9px] text-slate-400'>
                Hỗ trợ JPG, PNG, WEBP. Tối đa 10MB
              </p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type='file'
            accept='image/jpeg,image/png,image/webp,image/avif'
            className='hidden'
            onChange={handleFileSelect}
          />
        </div>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
        <div className='space-y-1'>
          <label className='text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1'>
            <CreditCard size={10} />
            Mã số sinh viên
          </label>
          <Input
            value={studentIdCard}
            onChange={(e) => setStudentIdCard(e.target.value)}
            placeholder='Ví dụ: B20DCCN123'
            className='text-xs h-9 rounded-xl font-semibold bg-white border-slate-200'
          />
        </div>
        <div className='space-y-1'>
          <label className='text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1'>
            <School size={10} />
            Tên trường học
          </label>
          <Input
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder='Ví dụ: Đại học Bách Khoa Hà Nội'
            className='text-xs h-9 rounded-xl font-semibold bg-white border-slate-200'
          />
        </div>
      </div>

      <Button
        type='submit'
        disabled={pending}
        className='w-full bg-primary hover:bg-red-700 text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold text-xs shadow-md disabled:opacity-50'
      >
        {pending ? (
          <>
            <RefreshCw size={14} className='animate-spin mr-1' />
            Đang xử lý...
          </>
        ) : (
          <>
            <Award size={14} className='mr-1' />
            {studentProfile ? 'Cập nhật hồ sơ HSSV' : 'Tạo hồ sơ HSSV'}
          </>
        )}
      </Button>
    </form>
  );
}
