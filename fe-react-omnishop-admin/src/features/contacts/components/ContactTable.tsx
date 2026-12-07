import { ChevronLeft, ChevronRight, Eye, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatVnDateTime } from '@/lib/vn-date';
import type { Contact } from '../contacts.types';

interface ContactTableProps {
  contactLoading: boolean;
  contactsData: Contact[];
  contactsPage: number;
  contactsTotalPages: number;
  contactsTotalCount: number;
  setContactsPage: (page: number) => void;
  onOpenDetails: (contact: Contact) => void;
}

function renderProcessor(processedBy: Contact['processedBy']) {
  if (processedBy && typeof processedBy === 'object' && 'name' in processedBy) {
    const roleLabel = processedBy.role === 'admin' ? 'Quản trị' : 'Staff';
    return (
      <span className="text-purple-600">
        {processedBy.name} ({roleLabel})
      </span>
    );
  }
  return (
    <span className="text-slate-400 italic font-normal">Đang chờ nhận ca</span>
  );
}

function getStatusBadgeClass(status: string): string {
  if (status === 'Đã xử lý') {
    return 'bg-emerald-50 text-emerald-600 border-emerald-200';
  }
  if (status === 'Đang xử lý') {
    return 'bg-blue-50 text-blue-600 border-blue-200 animate-pulse';
  }
  if (status === 'Đã hủy') {
    return 'bg-red-50 text-red-600 border-red-200';
  }
  return 'bg-amber-50 text-amber-600 border-amber-200';
}

export function ContactTable({
  contactLoading,
  contactsData,
  contactsPage,
  contactsTotalPages,
  contactsTotalCount,
  setContactsPage,
  onOpenDetails,
}: ContactTableProps) {
  if (contactLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent" />
        <span className="text-xs text-slate-400 mt-2 font-medium">
          Đang lấy danh sách yêu cầu khiếu nại...
        </span>
      </div>
    );
  }

  if (contactsData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <FolderOpen size={48} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold">
          Không có phiếu khiếu nại/yêu cầu nào khớp.
        </p>
      </div>
    );
  }

  return (
    <div className="p-0 overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[800px]">
        <thead>
          <tr className="bg-slate-50/50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
            <th className="py-4 px-6">Khách gửi phản hồi</th>
            <th className="py-4 px-6 min-w-[120px]">Chủ đề tiếp nhận</th>
            <th className="py-4 px-6">Thời gian gửi</th>
            <th className="py-4 px-6">Nội dung tóm lược</th>
            <th className="py-4 px-6">CSKH Phụ trách</th>
            <th className="py-4 px-6 min-w-[100px]">Trạng thái</th>
            <th className="py-4 px-6">Chi tiết</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100/70 dark:divide-slate-800/70 text-sm text-slate-700 dark:text-slate-300">
          {contactsData.map((contact) => (
            <tr
              key={contact._id}
              className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
            >
              <td className="py-4 px-6">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {contact.fullName}
                  </span>
                  <span className="text-xs text-slate-400">
                    {contact.phone} / {contact.email}
                  </span>
                </div>
              </td>
              <td className="py-4 px-6 min-w-[180px]">
                <span
                  className={`inline-block px-3 py-1 rounded-xl text-[10px] font-bold border uppercase text-center min-w-[130px] ${
                    contact.subject === 'Khiếu nại dịch vụ'
                      ? 'bg-red-50 text-red-600 border-red-200 animate-pulse'
                      : contact.subject === 'Thu cũ đổi mới'
                        ? 'bg-blue-50 text-blue-600 border-blue-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {contact.subject}
                </span>
              </td>
              <td className="py-4 px-6 text-xs text-slate-500">
                {formatVnDateTime(contact.createdAt)}
              </td>
              <td className="py-4 px-6 text-xs truncate max-w-[200px] text-slate-500 dark:text-slate-400">
                {contact.message}
              </td>
              <td className="py-4 px-6 font-bold text-xs">
                {renderProcessor(contact.processedBy)}
              </td>
              <td className="py-4 px-6">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getStatusBadgeClass(contact.status)}`}
                >
                  {contact.status}
                </span>
              </td>
              <td className="py-4 px-6 text-right whitespace-nowrap">
                <Button
                  onClick={() => onOpenDetails(contact)}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1.5 hover:text-didongviet-red border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-semibold py-4 rounded-xl"
                >
                  <Eye size={12} />
                  <span>Mở phiếu</span>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {contactsTotalPages > 1 && (
        <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium">
            Trang{' '}
            <strong className="text-slate-700 dark:text-slate-300">
              {contactsPage}
            </strong>{' '}
            trên{' '}
            <strong className="text-slate-700 dark:text-slate-300">
              {contactsTotalPages}
            </strong>{' '}
            (Tổng {contactsTotalCount} phản hồi)
          </span>
          <div className="flex gap-1.5">
            <Button
              disabled={contactsPage <= 1}
              onClick={() => setContactsPage(contactsPage - 1)}
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-200 cursor-pointer"
            >
              <ChevronLeft size={16} className="mr-1" /> Trước
            </Button>
            <Button
              disabled={contactsPage >= contactsTotalPages}
              onClick={() => setContactsPage(contactsPage + 1)}
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-200 cursor-pointer"
            >
              Sau <ChevronRight size={16} className="ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
