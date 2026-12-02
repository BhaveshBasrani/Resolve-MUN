import crypto from 'crypto';

// Server-only Admin Session & Auth utilities (NEVER imported into client components)
export const ADMIN_COOKIE_NAME = 'resolve_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Server-only signing secret (set ADMIN_SESSION_SECRET in Vercel env vars for production)
function getSigningSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.RESEND_API_KEY ||
    process.env.RECAPTCHA_SECRET_KEY ||
    'resolve-mun-2026-server-session-signing-key-v2'
  );
}

export const SERVER_ADMIN_EMAILS = (
  process.env.ADMIN_EMAILS ||
  'resolve.mun@gmail.com,munresolve@gmail.com,resolvemun@gmail.com,admin@resolvemun.in,support@resolvemun.in,abhilash@resolvemun.in,bhaveshkumarbasrani@gmail.com,adityabejugam@gmail.com,basraniniveditt@gmail.com,poorvikasetti@gmail.com,ruthwikreddy@gmail.com,ruthwik.reddy@gmail.com,k.reddy@gmail.com'
)
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Server-only allowed passwords (set ADMIN_PASSWORD in Vercel env vars to rotate anytime without code changes)
function getAllowedPasswords() {
  const envList = (process.env.ADMIN_PASSWORDS || process.env.ADMIN_PASSWORD || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (envList.length > 0) return envList;
  return ['abhilashisgoat', 'ResolveMUNAdmin2026@Secure', 'Resolve2026'];
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyServerAdminPassword(password) {
  const clean = String(password || '').trim();
  if (!clean) return false;
  return getAllowedPasswords().some((allowed) => safeEqual(clean, allowed));
}

export function createAdminSessionToken(email = 'admin@resolvemun.in') {
  const payload = {
    email: String(email || 'admin@resolvemun.in').trim().toLowerCase(),
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token) {
  try {
    const raw = String(token || '').trim();
    if (!raw || !raw.includes('.')) return null;
    const [encoded, sig] = raw.split('.');
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encoded)
      .digest('base64url');
    if (!safeEqual(sig, expectedSig)) return null;

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch (_) {
    return null;
  }
}

export function getAdminSessionFromRequest(request) {
  try {
    const cookieVal = request.cookies?.get?.(ADMIN_COOKIE_NAME)?.value;
    if (cookieVal) {
      return verifyAdminSessionToken(cookieVal);
    }
    const cookieHeader = request.headers?.get?.('cookie') || '';
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${ADMIN_COOKIE_NAME}=`));
    if (match) {
      const val = decodeURIComponent(match.slice(ADMIN_COOKIE_NAME.length + 1));
      return verifyAdminSessionToken(val);
    }
  } catch (_) {}
  return null;
}

/**
 * Authorizes an incoming admin API request via:
 * 1. Signed HttpOnly session cookie (primary — zero secrets in browser JS)
 * 2. Optional server-to-server Authorization: Bearer <ADMIN_API_SECRET> header
 */
export function isAdminRequestAuthorized(request) {
  if (getAdminSessionFromRequest(request)) return true;

  const serverSecret = process.env.ADMIN_API_SECRET;
  if (serverSecret) {
    const authHeader = request.headers?.get?.('authorization') || '';
    if (authHeader.startsWith('Bearer ') && safeEqual(authHeader.slice(7).trim(), serverSecret)) {
      return true;
    }
  }
  return false;
}

/**
 * Verify a Firebase Google Sign-In ID token on the server using Firebase Identity Toolkit REST API
 */
export async function verifyFirebaseAdminIdToken(idToken) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!idToken || !apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = data?.users?.[0];
    const email = String(user?.email || '').trim().toLowerCase();
    if (!email || !user?.emailVerified) return null;
    if (!SERVER_ADMIN_EMAILS.includes(email)) return null;
    return { email, displayName: user.displayName || email.split('@')[0] };
  } catch (_) {
    return null;
  }
}
