'use client';

import { useState, useEffect } from 'react';
import { Send, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ContactFormClient() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    subject: 'Tư vấn mua hàng',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.phone || !formData.message) {
      setAlert({ type: 'error', message: 'Vui lòng điền đầy đủ các thông tin bắt buộc (*)' });
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';
      const res = await fetch(`${apiUrl}/contacts/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setAlert({
          type: 'success',
          message: 'Gửi yêu cầu thành công! Chúng tôi sẽ liên hệ lại sớm nhất.',
        });
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          subject: 'Tư vấn mua hàng',
          message: '',
        });
      } else {
        setAlert({ type: 'error', message: data.message || 'Lỗi khi gửi thông tin' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối máy chủ' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {alert && (
        <div
          className={`fixed bottom-4 right-4 z-50 p-3 rounded-xl shadow-lg border flex items-center gap-2 animate-in fade-in slide-in-from-bottom-5 duration-300 max-w-sm ${
            alert.type === 'success'
              ? 'bg-green-50/95 border-green-200 text-green-800'
              : 'bg-red-50/95 border-red-200 text-red-800'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle size={16} className='text-green-600 flex-shrink-0' />
          ) : (
            <AlertCircle size={16} className='text-red-600 flex-shrink-0' />
          )}
          <span className='text-[11px] font-semibold'>{alert.message}</span>
        </div>
      )}

      <div className='bg-white rounded-2xl border border-slate-100 shadow-xs p-6 sm:p-8'>
        <h2 className='text-sm font-black text-slate-800 uppercase mb-2'>
          Gửi tin nhắn cho chúng tôi
        </h2>
        <p className='text-xs text-slate-500 mb-6'>
          Quý khách vui lòng điền đầy đủ thông tin để được hỗ trợ tốt nhất.
        </p>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='space-y-1.5'>
              <label className='text-[10px] font-bold text-slate-500 uppercase'>Họ và tên *</label>
              <Input
                name='fullName'
                value={formData.fullName}
                onChange={handleChange}
                placeholder='Nguyễn Văn A'
                className='text-xs h-10'
              />
            </div>
            <div className='space-y-1.5'>
              <label className='text-[10px] font-bold text-slate-500 uppercase'>Số điện thoại *</label>
              <Input
                name='phone'
                value={formData.phone}
                onChange={handleChange}
                placeholder='09xx.xxx.xxx'
                className='text-xs h-10'
              />
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='space-y-1.5'>
              <label className='text-[10px] font-bold text-slate-500 uppercase'>Email *</label>
              <Input
                name='email'
                type='email'
                value={formData.email}
                onChange={handleChange}
                placeholder='email@domain.com'
                className='text-xs h-10'
              />
            </div>
            <div className='space-y-1.5'>
              <label className='text-[10px] font-bold text-slate-500 uppercase'>
                Vấn đề cần hỗ trợ
              </label>
              <select
                name='subject'
                value={formData.subject}
                onChange={handleChange}
                className='w-full text-xs h-10 rounded-lg border border-slate-200 bg-white px-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-semibold text-slate-700 cursor-pointer'
              >
                <option value='Tư vấn mua hàng'>Tư vấn mua hàng</option>
                <option value='Khiếu nại dịch vụ'>Khiếu nại dịch vụ</option>
                <option value='Hỗ trợ kỹ thuật'>Hỗ trợ kỹ thuật</option>
                <option value='Bảo hành sản phẩm'>Bảo hành sản phẩm</option>
                <option value='Thu cũ đổi mới'>Thu cũ đổi mới</option>
                <option value='Khác'>Vấn đề khác</option>
              </select>
            </div>
          </div>

          <div className='space-y-1.5'>
            <label className='text-[10px] font-bold text-slate-500 uppercase'>
              Nội dung chi tiết *
            </label>
            <textarea
              name='message'
              value={formData.message}
              onChange={handleChange}
              placeholder='Mô tả chi tiết vấn đề bạn đang gặp phải hoặc thông tin cần tư vấn...'
              className='w-full text-xs p-3 min-h-[120px] rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-y font-semibold text-slate-700'
            />
          </div>

          <Button
            type='submit'
            disabled={submitting}
            className='w-full sm:w-auto px-8 bg-primary hover:bg-brand-primary-dark text-white h-11 rounded-xl font-bold border-none shadow-md cursor-pointer text-xs flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100'
          >
            {submitting ? (
              'Đang gửi...'
            ) : (
              <>
                <Send size={16} /> Gửi yêu cầu hỗ trợ
              </>
            )}
          </Button>
        </form>
      </div>
    </>
  );
}
