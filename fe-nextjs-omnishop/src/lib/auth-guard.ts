const PROTECTED_PREFIXES = ['/profile', '/checkout'];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function getAuthRedirectPath(
  pathname: string,
  search: string,
  sessionToken: string | undefined,
): string | null {
  if (!isProtectedPath(pathname)) {
    return null;
  }

  if (sessionToken && sessionToken.trim().length > 0) {
    return null;
  }

  const target = `${pathname}${search}`;
  return `/login?redirect=${encodeURIComponent(target)}`;
}
