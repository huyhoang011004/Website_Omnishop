import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface AccessDeniedProps {
  title?: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
}

export function AccessDenied({
  title = 'Quyền truy cập bị từ chối',
  description = 'Tài khoản của bạn không có đặc quyền truy cập khu vực này. Khu vực này chỉ dành cho Quản trị viên cấp cao.',
  backTo = '/',
  backLabel = 'Quay lại Tổng quan',
}: AccessDeniedProps) {
  return (
    <div className="flex items-center justify-center min-h-[70vh] p-6">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-500/30 rounded-2xl p-8 text-center shadow-lg">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 text-red-500 mb-6 border border-red-500/20">
          <ShieldAlert size={36} />
        </div>
        <h1 className="text-xl font-bold text-red-600 mb-2">{title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
          {description}
        </p>
        <Button asChild variant="outline" className="gap-2">
          <Link to={backTo}>
            <ArrowLeft size={16} />
            {backLabel}
          </Link>
        </Button>
      </div>
    </div>
  );
}
