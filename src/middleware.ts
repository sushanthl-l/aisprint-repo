import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';

const protectedRoutes = ['/', '/mcqs'];
const publicRoutes = ['/login', '/signup'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  );
  const isPublicRoute = publicRoutes.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  );
  const isAuthApiRoute = pathname.startsWith('/api/auth/');
  
  if (isAuthApiRoute) {
    return NextResponse.next();
  }
  
  const { env } = await getCloudflareContext();
  const sessionCookie = request.cookies.get('session')?.value;
  const session = sessionCookie ? await verifySession(sessionCookie, env.SESSION_SECRET) : null;
  
  if (isProtectedRoute && !session) {
    const url = new URL('/login', request.url);
    return NextResponse.redirect(url);
  }
  
  if (isPublicRoute && session) {
    const url = new URL('/mcqs', request.url);
    return NextResponse.redirect(url);
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
