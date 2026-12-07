import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getAuthRedirectPath } from '@/lib/auth-guard';

export function proxy(request: NextRequest) {
  const sessionToken = request.cookies.get('session_token')?.value;
  const redirectPath = getAuthRedirectPath(
    request.nextUrl.pathname,
    request.nextUrl.search,
    sessionToken,
  );

  if (redirectPath) {
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
