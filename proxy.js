import { NextResponse } from 'next/server';

export function proxy(request) {
  const url = request.nextUrl.clone();
  url.pathname = '/';
  url.search = '';
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: [
    '/delegation',
    '/delegation/:path*',
    '/matrix',
    '/matrix/:path*',
    '/brochure',
    '/brochure/:path*',
    '/liability',
    '/liability/:path*',
    '/leaderboard',
    '/leaderboard/:path*',
    '/leaderborad',
    '/leaderborad/:path*',
    '/oc',
    '/oc/:path*',
    '/secretariat',
    '/secretariat/:path*',
    '/portal',
    '/portal/:path*',
    '/auth',
    '/auth/:path*',
    '/dashboard',
    '/dashboard/:path*',
    '/register',
    '/register/:path*',
    '/apply',
    '/apply/:path*',
    '/northfield',
    '/northfield/:path*',
    '/lumen',
    '/lumen/:path*',
    '/transfer',
    '/transfer/:path*',
    '/scan',
    '/scan/:path*',
  ],
};
