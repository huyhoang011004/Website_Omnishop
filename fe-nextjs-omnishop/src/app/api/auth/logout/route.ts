import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refreshToken')?.value;

    if (refreshToken) {
      const apiUrl =
        (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';
      try {
        const res = await fetch(`${apiUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken }),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          console.warn('Backend logout revocation returned:', res.status);
        }
      } catch (beError) {
        console.error('Backend logout revocation error:', beError);
      }
    }

    // Luôn xóa cookie phía Next.js kể cả khi BE không phản hồi
    cookieStore.delete('session_token');
    cookieStore.delete('refreshToken');

    return NextResponse.json({
      success: true,
      message: 'Đăng xuất thành công.',
    });
  } catch (error) {
    console.error('Logout handler error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi hệ thống khi đăng xuất.' },
      { status: 500 },
    );
  }
}
