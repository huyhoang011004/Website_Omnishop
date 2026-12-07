import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { extractErrorMessage } from '@/lib/error-handler';
import { useAdminAuthStore } from './auth.store';

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const user = useAdminAuthStore((state) => state.user);
  const login = useAdminAuthStore((state) => state.login);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (
      user &&
      (user.role === 'admin' ||
        user.role === 'staff' ||
        user.role === 'branch_manager')
    ) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const loggedUser = await login(values.email, values.password);
      if (
        loggedUser.role !== 'admin' &&
        loggedUser.role !== 'staff' &&
        loggedUser.role !== 'branch_manager'
      ) {
        await useAdminAuthStore.getState().logout();
        toast.error('Tài khoản của bạn không có quyền truy cập Admin');
        return;
      }
      toast.success(`Chào mừng ${loggedUser.name} quay trở lại!`);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      toast.error(extractErrorMessage(err, 'Đăng nhập thất bại'));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <Card className="w-full max-w-md shadow-xl border-slate-200 dark:border-slate-800">
        <CardHeader className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 mx-auto">
            <span className="text-2xl font-black text-didongviet-red tracking-tight">
              Di Động Việt
            </span>
            <span className="bg-didongviet-red/10 text-didongviet-red text-xs font-bold px-2.5 py-0.5 rounded-full border border-didongviet-red/20 uppercase">
              Admin
            </span>
          </div>
          <CardTitle className="text-xl">Đăng nhập Quản trị</CardTitle>
          <CardDescription>
            Sử dụng tài khoản Admin, Quản lý chi nhánh hoặc Staff để truy cập hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@didongviet.vn"
                  className="pl-9"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9"
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-didongviet-red hover:bg-didongviet-dark-red text-white cursor-pointer"
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Đăng nhập
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
