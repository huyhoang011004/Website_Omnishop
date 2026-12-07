'use client';

import React from 'react';
import {
  Award,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { StudentProfile, HSSVStatus } from '@/types/student';
import StudentVerifiedView from './StudentVerifiedView';
import StudentProfileForm from './StudentProfileForm';

interface StudentProfileTabProps {
  studentProfile: StudentProfile | null;
  onSubmit: (formData: FormData) => Promise<void>;
  pending: boolean;
  onRefresh: () => void;
}

const STATUS_CONFIG: Record<HSSVStatus, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  'Chưa xác thực': {
    label: 'Chưa xác thực',
    color: 'text-slate-500',
    bg: 'bg-slate-100 border-slate-200',
    icon: <AlertCircle size={14} />,
  },
  'Đang chờ': {
    label: 'Đang chờ duyệt',
    color: 'text-amber-600',
    bg: 'bg-amber-50 border-amber-200',
    icon: <Clock size={14} />,
  },
  'Đã xác thực': {
    label: 'Đã xác thực',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 border-emerald-200',
    icon: <CheckCircle size={14} />,
  },
  'Bị từ chối': {
    label: 'Bị từ chối',
    color: 'text-red-600',
    bg: 'bg-red-50 border-red-200',
    icon: <XCircle size={14} />,
  },
};

export default function StudentProfileTab({
  studentProfile,
  onSubmit,
  pending,
  onRefresh,
}: StudentProfileTabProps) {
  const status = (studentProfile?.isHSSVVerified as HSSVStatus) || 'Chưa xác thực';
  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG['Chưa xác thực'];
  const isVerified = status === 'Đã xác thực';

  return (
    <div className='space-y-4 animate-in fade-in duration-200 text-left'>
      {/* Trạng thái HSSV */}
      <div className='bg-white rounded-xl border border-slate-100 shadow-xs p-5'>
        <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-4'>
          <div className='flex items-center gap-2'>
            <Award size={16} className='text-purple-500' />
            <h2 className='text-xs font-black text-slate-800 uppercase tracking-tight'>
              Đặc quyền Học sinh - Sinh viên
            </h2>
          </div>
          <div className='flex items-center gap-2'>
            <span
              className={`px-2.5 py-1 rounded-full text-[9px] font-bold border flex items-center gap-1 ${statusCfg.bg} ${statusCfg.color}`}
            >
              {statusCfg.icon}
              {statusCfg.label}
            </span>
            <button
              onClick={onRefresh}
              className='p-1.5 rounded-lg hover:bg-slate-100 transition-colors border-none cursor-pointer'
              title='Làm mới'
            >
              <RefreshCw size={14} className='text-slate-400' />
            </button>
          </div>
        </div>

        {isVerified && studentProfile ? (
          <StudentVerifiedView studentProfile={studentProfile} />
        ) : (
          <StudentProfileForm
            studentProfile={studentProfile}
            status={status}
            onSubmit={onSubmit}
            pending={pending}
          />
        )}
      </div>

      {/* Thông tin đặc quyền (chỉ khi chưa xác thực) */}
      {!isVerified && (
        <div className='bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-100 p-4'>
          <div className='flex items-start gap-3'>
            <Award size={18} className='text-purple-500 flex-shrink-0 mt-0.5' />
            <div>
              <h3 className='text-xs font-black text-purple-800 mb-1'>
                Đặc quyền dành riêng cho HSSV
              </h3>
              <ul className='space-y-1'>
                <li className='text-[10px] text-purple-600 flex items-center gap-1.5'>
                  <CheckCircle size={10} className='text-purple-400' />
                  Giảm từ 200k - 600k khi mua sắm tại OmniShop
                </li>
                <li className='text-[10px] text-purple-600 flex items-center gap-1.5'>
                  <CheckCircle size={10} className='text-purple-400' />
                  Voucher độc quyền dành riêng cho HSSV đã xác thực
                </li>
                <li className='text-[10px] text-purple-600 flex items-center gap-1.5'>
                  <CheckCircle size={10} className='text-purple-400' />
                  Ưu đãi trả góp 0% dành cho sinh viên
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
