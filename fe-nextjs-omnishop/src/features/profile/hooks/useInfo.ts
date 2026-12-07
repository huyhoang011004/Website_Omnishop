import { useState, useEffect, useContext, useTransition } from 'react';
import { ProfileContext } from '@/app/(shop)/profile/layout';
import { updateProfile } from '../actions/info-actions';
import { fetchStudentProfile, uploadStudentCardFetch, updateStudentProfileFetch } from '../actions/student-actions';
import { StudentProfile } from '@/types/student';
import { useProfileAddresses } from './useProfileAddresses';
import { useProfilePassword } from './useProfilePassword';

export function useInfo() {
  const { user, setUser, studentProfile: contextStudentProfile } = useContext(ProfileContext);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(contextStudentProfile || null);

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'password' | 'student'>('profile');

  // State Tab 1: Hồ sơ
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [saving, setSaving] = useState(false);

  // State Student Profile
  const [studentPending, startStudent] = useTransition();

  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const addressState = useProfileAddresses({ user, setUser, setAlert });
  const passwordState = useProfilePassword(setAlert);

  const [prevUser, setPrevUser] = useState(user);
  if (user !== prevUser) {
    setPrevUser(user);
    if (user) {
      setEditName(user.name || '');
      setEditPhone(user.phone || '');
    }
  }

  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => setAlert(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!editName.trim()) {
      setAlert({ type: 'error', message: 'Họ và tên không được để trống' });
      return;
    }
    setSaving(true);
    try {
      const data = await updateProfile({
        name: editName,
        phone: editPhone,
        address: Array.isArray(user.address) ? user.address : [],
      });
      if (data.success) {
        setAlert({ type: 'success', message: 'Cập nhật hồ sơ thành công!' });
        setIsEditing(false);
        setUser(data.data);
      } else {
        setAlert({ type: 'error', message: data.message || 'Có lỗi xảy ra' });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      setAlert({ type: 'error', message });
    } finally {
      setSaving(false);
    }
  };

  // Refresh student profile từ API (client fetch — tự động gửi cookie)
  const studentProfileRefresh = async () => {
    const result = await fetchStudentProfile();
    if (result.success && result.data) {
      setStudentProfile(result.data);
    }
  };

  // Nộp / Cập nhật hồ sơ HSSV (gửi cả ảnh + thông tin trong 1 lần)
  const handleSubmitStudentProfile = async (formData: FormData) => {
    startStudent(async () => {
      const file = formData.get('studentCardImage') as File | null;

      if (file && file.size > 0) {
        const uploadFormData = new FormData();
        uploadFormData.append('studentCardImage', file);
        const uploadResult = await uploadStudentCardFetch(uploadFormData);
        if (!uploadResult.success) {
          setAlert({ type: 'error', message: uploadResult.message || 'Tải ảnh thẻ thất bại!' });
          return;
        }
      }

      const studentIdCard = formData.get('studentIdCard') as string;
      const schoolName = formData.get('schoolName') as string;

      const updateResult = await updateStudentProfileFetch({
        studentIdCard: studentIdCard || undefined,
        schoolName: schoolName || undefined,
      });

      if (updateResult.success) {
        setAlert({ type: 'success', message: updateResult.message || 'Cập nhật hồ sơ HSSV thành công!' });
        await studentProfileRefresh();
      } else {
        setAlert({ type: 'error', message: updateResult.message || 'Cập nhật thất bại!' });
      }
    });
  };

  return {
    user,
    setUser,
    studentProfile,
    studentPending,
    handleSubmitStudentProfile,
    studentProfileRefresh,
    activeTab,
    setActiveTab,
    isEditing,
    setIsEditing,
    editName,
    setEditName,
    editPhone,
    setEditPhone,
    saving,
    alert,
    setAlert,
    handleSaveProfile,
    ...addressState,
    ...passwordState,
  };
}
