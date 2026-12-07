'use client';

import React from 'react';
import { CheckCircle } from 'lucide-react';
import { StudentProfile } from '@/types/student';
import { resolveImageUrl } from '@/lib/utils';

interface StudentVerifiedViewProps {
  studentProfile: StudentProfile;
}

export default function StudentVerifiedView({ studentProfile }: StudentVerifiedViewProps) {
  return (
    <div className='space-y-4'>
      <div className='bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3'>
        <CheckCircle size={20} className='text-emerald-500 flex-shrink-0' />
        <div>
          <p className='text-xs font-bold text-emerald-700'>
            Tài khoản của bạn đã được xác thực HSSV!
          </p>
          <p className='text-[10px] text-emerald-600 mt-0.5'>
            Bạn đã mở khóa đặc quyền mua sắm với giá ưu đãi dành riêng cho HSSV.
          </p>
        </div>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
        <div className='space-y-1'>
          <span className='text-[9px] font-black text-slate-400 uppercase tracking-wider block'>
            Mã số sinh viên
          </span>
          <span className='text-xs font-bold text-slate-700 block'>
            {studentProfile.studentIdCard || '---'}
          </span>
        </div>
        <div className='space-y-1'>
          <span className='text-[9px] font-black text-slate-400 uppercase tracking-wider block'>
            Trường học
          </span>
          <span className='text-xs font-bold text-slate-700 block'>
            {studentProfile.schoolName || '---'}
          </span>
        </div>
      </div>

      {studentProfile.studentCardImage && (
        <div className='space-y-1.5'>
          <span className='text-[9px] font-black text-slate-400 uppercase tracking-wider block'>
            Ảnh thẻ sinh viên
          </span>
          <div className='bg-slate-50 rounded-xl overflow-hidden border border-slate-200 max-h-[250px] flex items-center justify-center p-2'>
            <img
              src={resolveImageUrl(studentProfile.studentCardImage)}
              alt='Thẻ sinh viên'
              className='max-h-[230px] w-auto object-contain rounded-lg'
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/auth-image.webp';
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
