import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/rateLimit';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminSessionFromRequest,
  verifyServerAdminPassword,
  verifyFirebaseAdminIdToken,
} from '@/lib/adminAuth';

export async function GET(request) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  return NextResponse.json(
    { authenticated: true, email: session.email },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  // Strict rate limit to prevent brute-force login attempts (10 attempts per minute per IP)
  const rl = enforceRateLimit(request, { keyPrefix: 'admin_auth_post', limit: 10, windowMs: 60_000 });
  if (rl) return rl;

  try {
    const body = await request.json();
    const mode = String(body.mode || 'password').toLowerCase();
    let verifiedEmail = '';

    if (mode === 'google') {
      const idToken = String(body.idToken || '').trim();
      const verifiedUser = await verifyFirebaseAdminIdToken(idToken);
      if (!verifiedUser) {
        return NextResponse.json(
          { authenticated: false, message: 'Google account is not authorized for Secretariat Admin access.' },
          { status: 403 }
        );
      }
      verifiedEmail = verifiedUser.email;
    } else {
      const password = String(body.password || body.pin || '').trim();
      const email = String(body.email || 'admin@resolvemun.in').trim().toLowerCase();
      if (!verifyServerAdminPassword(password)) {
        return NextResponse.json(
          { authenticated: false, message: 'Invalid admin credentials.' },
          { status: 401 }
        );
      }
      verifiedEmail = email || 'admin@resolvemun.in';
    }

    const token = createAdminSessionToken(verifiedEmail);
    const res = NextResponse.json(
      { authenticated: true, email: verifiedEmail },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12, // 12 hours
    });
    return res;
  } catch (err) {
    return NextResponse.json({ authenticated: false, message: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false, loggedOut: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
