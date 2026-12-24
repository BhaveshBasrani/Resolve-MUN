import { NextResponse } from 'next/server';
import { supabase, resolveFlashSale } from '@/lib/supabase';
import { getDelegateReferralCode, RES_POINTS_PER_REFERRAL } from '@/lib/referrals';
import { enforceRateLimit } from '@/lib/rateLimit';
import { sendTransactionalEmail, RESOLVE_CC_EMAIL } from '@/lib/mailer';

const BASE_DELEGATE_FEE = 2670;
const SECRETARIAT_CASH_POOL = 300;
const DEFAULT_MAX_DISCOUNT = 300;
const PRIORITY_CASH_POOL = 400;
const PRIORITY_BASE_FEE = 2500;
const ROUND_1_START_MS = new Date('2026-12-14T00:00:00+05:30').getTime();

function computeReferralPayoutForDelegate(d, cfg = {}) {
  const ts = new Date(d?.createdAt || d?.created_at || d?.timestamp || 0).getTime();
  const isPriorityRound = Number.isFinite(ts) && ts > 0 && ts < ROUND_1_START_MS;
  if (isPriorityRound) {
    const paid = Number(d?.registrationFee || 0);
    const discount =
      paid > 0
        ? Math.max(0, Math.min(PRIORITY_CASH_POOL, PRIORITY_BASE_FEE - paid))
        : Math.max(0, Math.min(PRIORITY_CASH_POOL, Number(cfg?.discountAmount || 0)));
    return {
      discount,
      commission: Math.max(0, PRIORITY_CASH_POOL - discount),
      round: 'Priority Round',
    };
  }
  const discount = Math.max(0, Math.min(SECRETARIAT_CASH_POOL, Number(cfg?.discountAmount || 0)));
  return {
    discount,
    commission: Math.max(0, SECRETARIAT_CASH_POOL - discount),
    round: 'Round 1',
  };
}

const ADMIN_EMAILS = [
  'bhaveshkumarbasrani@gmail.com',
  'resolve.mun@gmail.com',
];

// In-memory fallback mirror for custom Secretariat codes in case Supabase write is throttled
const memorySecretariatCodes = new Map();

// Legacy partner & ambassador codes (fallback alongside dynamic Supabase system_settings.referral_codes)
const LEGACY_PARTNER_CODES = {
  SBXS2026: 2500, AETHERXR2026: 2500, DIYA: 2500, ICFAI: 2000, NYA200: 2500,
  SOLARIS: 2500, PROMOTION: 2500, UNT100: 2500, HET100: 2500, YCE200: 2500,
  AN69: 2500, ATHENAXR2026: 2500, STYLE100: 2500, TTG300: 2300, PARNIKA200: 2500,
  RAYON67: 2500, IRISXRESOLVE: 2500, ABHINAYA200: 2500, SKA200: 1999,
  AVETE99: 2500, BHAFN01: 2500, POOCF02: 2500, RAYFM03: 2500, JAYFM04: 2500,
  NIKSH05: 2500, AARCL06: 2500, SNVPU99: 2500, SWASG07: 2500, KANDG08: 2500,
  ROHDD09: 2500, DHACS10: 2500, JOTDC11: 2500, RAACA12: 2500, RISCO13: 2500,
  ABHCA14: 2500, ADYSA15: 2500, GAYFH16: 2500, AARDM17: 2500, ABHCC18: 2500,
  HIMCI19: 2500, DEVOC20: 2500, DHASP21: 2500, HAVST22: 2500, NIPLG23: 2500,
  MEGDA24: 2500, RYAMK25: 2500, SHRPL26: 2500, TANHP27: 2500, HEMOR28: 2500,
  AKAUF29: 2500, ANAUO30: 2500, CHAUO31: 2500, LIKUM32: 2500, VAIUM33: 2500,
  ISHUD34: 2500, MOKUD35: 2500, PARUD36: 2500, NIYUH37: 2500, SAAUH38: 2500,
  DEEUC39: 2500, PRAUC40: 2500, VIGUP41: 2500, YUVUT42: 2500,
};

function normalizeCode(c) {
  return String(c || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

function parseCodesArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) { }
  }
  return [];
}

async function loadSiteSettingsRow() {
  if (!supabase) {
    const fs = resolveFlashSale();
    return {
      baseFee: fs.active && fs.fee ? fs.fee : BASE_DELEGATE_FEE,
      maxDiscount: DEFAULT_MAX_DISCOUNT,
      referralCodes: [],
      flashSale: fs,
    };
  }
  try {
    const { data: sysData } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', 'global')
      .maybeSingle();
    const flashSale = resolveFlashSale(sysData || {});
    const regularBaseFee =
      Number(
        sysData?.delegate_fee ??
        sysData?.delegate_base_fee ??
        BASE_DELEGATE_FEE
      ) || BASE_DELEGATE_FEE;
    const baseFee = flashSale.active && flashSale.fee ? flashSale.fee : regularBaseFee;
    const maxDiscount =
      sysData?.max_discount !== undefined && sysData?.max_discount !== null
        ? Math.max(0, Number(sysData.max_discount))
        : DEFAULT_MAX_DISCOUNT;

    const map = new Map();
    for (const c of parseCodesArray(sysData?.referral_codes)) {
      const k = normalizeCode(c?.code);
      if (k) map.set(k, { ...c, code: k });
    }
    return { row: sysData || { id: 'global' }, baseFee, regularBaseFee, maxDiscount, flashSale, referralCodes: Array.from(map.values()) };
  } catch (_) {
    const fs = resolveFlashSale();
    return { baseFee: fs.active && fs.fee ? fs.fee : BASE_DELEGATE_FEE, maxDiscount: DEFAULT_MAX_DISCOUNT, flashSale: fs, referralCodes: [] };
  }
}

async function saveReferralCodesToSettings(_existingRow, updatedCodes) {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('system_settings')
      .upsert(
        {
          id: 'global',
          referral_codes: updatedCodes,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
    if (!error) return true;
    console.warn('[API /api/referrals] system_settings upsert error:', error.message);
  } catch (err) {
    console.warn('[API /api/referrals] saveReferralCodesToSettings notice:', err.message);
  }
  return false;
}

async function uploadBase64ProofToStorage(base64Str, folder, prefix) {
  if (!supabase || !base64Str || !String(base64Str).startsWith('data:')) return '';
  try {
    const match = String(base64Str).match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
    if (!match) return '';
    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
    const fileName = `${folder}/${prefix}_${Date.now()}.${ext}`;
    const { data, error } = await supabase.storage
      .from('resolve-uploads')
      .upload(fileName, buffer, { contentType: mimeType, upsert: true });
    if (!error && data) {
      const { data: pub } = supabase.storage.from('resolve-uploads').getPublicUrl(fileName);
      return pub?.publicUrl || '';
    }
  } catch (_) { }
  return '';
}

function mergeCodesWithMemory(dbCodes = []) {
  const map = new Map();
  for (const c of dbCodes) {
    const k = normalizeCode(c.code);
    if (k) map.set(k, { ...c, code: k });
  }
  for (const [k, v] of memorySecretariatCodes.entries()) {
    map.set(k, { ...v, code: k });
  }
  return Array.from(map.values());
}

async function fetchAllDelegateRows() {
  if (!supabase) return [];
  const [r1, r2] = await Promise.allSettled([
    supabase.from('delegates').select('*'),
    supabase.from('delegate_applications').select('*'),
  ]);
  const seen = new Set();
  const list = [];
  const combined = [
    ...(r2.status === 'fulfilled' ? r2.value.data || [] : []),
    ...(r1.status === 'fulfilled' ? r1.value.data || [] : []),
  ];
  for (const row of combined) {
    const em = String(row.email || '').trim().toLowerCase();
    const rawId = row.reg_id || row.delegate_id || row.id;
    const resolvedId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(rawId || ''))
      ? `RM-${String(rawId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
      : String(rawId || '').replace(/^RM26-DEL-/i, 'RM-');
    const key = em || resolvedId;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push({
      id: resolvedId,
      rawRegId: String(row.reg_id || row.delegate_id || ''),
      rawUuid: String(row.id || ''),
      name: row.name || row.full_name || 'Delegate',
      email: em,
      referralCode: normalizeCode(row.referral || row.referral_code),
      paymentStatus: String(row.payment_status || '').toUpperCase(),
      status: String(row.status || '').toUpperCase(),
      registrationFee: Number(row.registration_fee ?? row.fee ?? 0) || 0,
      createdAt: row.created_at || null,
    });
  }
  return list;
}

function isRowVerified(row) {
  const pay = String(row.paymentStatus || '').toUpperCase().trim();
  const st = String(row.status || '').toUpperCase().trim();
  if (pay.includes('FAIL') || pay.includes('REJECT') || st.includes('FAIL')) return false;
  if (pay.includes('PENDING') || pay.includes('REVIEW')) return false;
  return pay === 'VERIFIED' || pay === 'PAID' || pay === 'APPROVED' || st === 'ALLOTTED' || st === 'PAYMENT_VERIFIED';
}

export async function GET(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'referrals_get', limit: 60, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const { searchParams } = new URL(request.url);
    const rawCode = searchParams.get('code');
    const rawEmail = searchParams.get('email');
    const rawOcEmail = searchParams.get('ocEmail');
    const rawLumenEmail = searchParams.get('lumenEmail');
    const rawNorthfieldEmail = searchParams.get('northfieldEmail');
    const mode = searchParams.get('mode');

    // MODE 00B: Public Live Secretariat & OC Referral Leaderboard (?mode=leaderboard)
    if (mode === 'leaderboard') {
      try {
        const [{ referralCodes: dbCodes }, delegates, rosterRes, ocRes] = await Promise.all([
          loadSiteSettingsRow(),
          fetchAllDelegateRows(),
          supabase
            ? supabase.from('secretariat_roster').select('full_name, email, allotted_role, avatar_url')
            : Promise.resolve({ data: [] }),
          supabase
            ? supabase.from('oc_applications').select('full_name, email, allocated_department, department1')
            : Promise.resolve({ data: [] }),
        ]);

        const rosterByEmail = new Map();
        for (const r of rosterRes?.data || []) {
          const em = String(r.email || '').trim().toLowerCase();
          if (em) rosterByEmail.set(em, r);
        }
        const ocByEmail = new Map();
        for (const o of ocRes?.data || []) {
          const em = String(o.email || '').trim().toLowerCase();
          if (em) ocByEmail.set(em, o);
        }

        const allCodes = mergeCodesWithMemory(dbCodes).filter((c) => c && c.active !== false && c.code);
        const byOwner = new Map();

        for (const c of allCodes) {
          const codeUp = normalizeCode(c.code);
          if (!codeUp) continue;
          if (c.type === 'SOCIALS_INVITE') continue;
          const ownerEmail = String(c.ownerEmail || '').trim().toLowerCase();
          const ownerName = String(c.ownerName || c.ambassador || c.label || codeUp)
            .replace(/\s*\((Secretariat|OC)\)\s*/gi, '')
            .trim();
          const ownerKey = ownerEmail || ownerName.toLowerCase();
          const discount = Math.max(0, Math.min(SECRETARIAT_CASH_POOL, Number(c.discountAmount ?? 0)));
          const commission = Math.max(0, SECRETARIAT_CASH_POOL - discount);

          const rosterMatch = ownerEmail ? rosterByEmail.get(ownerEmail) : null;
          const ocMatch = ownerEmail ? ocByEmail.get(ownerEmail) : null;
          const isOc =
            !rosterMatch &&
            (Boolean(ocMatch) || String(c.label || '').toLowerCase().includes('(oc)'));

          if (!byOwner.has(ownerKey)) {
            byOwner.set(ownerKey, {
              id: ownerKey.replace(/[^a-z0-9]/g, '').slice(0, 16) || codeUp,
              name: rosterMatch?.full_name || ocMatch?.full_name || ownerName || codeUp,
              role: rosterMatch?.allotted_role || ocMatch?.allocated_department || ocMatch?.department1 || (isOc ? 'Organizing Committee' : 'Secretariat'),
              teamType: isOc ? 'OC' : 'Secretariat',
              avatarUrl: String(rosterMatch?.avatar_url || '').trim(),
              codes: [],
              topCode: codeUp,
              topCommission: commission,
              verifiedCount: 0,
              pendingCount: 0,
              totalCount: 0,
              cashEarned: 0,
              pendingCash: 0,
              _ownerEmail: ownerEmail,
            });
          }

          const entry = byOwner.get(ownerKey);
          if (!entry.codes.includes(codeUp)) entry.codes.push(codeUp);
          if (commission > entry.topCommission) {
            entry.topCommission = commission;
            entry.topCode = codeUp;
          }

          for (const d of delegates) {
            if (d.referralCode !== codeUp) continue;
            // Skip self-referrals, free Lumen transfers, and Socials Passes (no rem on Socials)
            if (ownerEmail && d.email === ownerEmail) continue;
            const idUp = String(d.id || '').toUpperCase();
            if (idUp.startsWith('RM-LMN-') || idUp.startsWith('RM-SOC-') || idUp.startsWith('RM-NF-')) continue;
            const { commission: delComm } = computeReferralPayoutForDelegate(d, c);
            entry.totalCount += 1;
            if (isRowVerified(d)) {
              entry.verifiedCount += 1;
              entry.cashEarned += delComm;
            } else if (!String(d.paymentStatus || '').includes('FAIL') && !String(d.paymentStatus || '').includes('REJECT')) {
              entry.pendingCount += 1;
              entry.pendingCash += delComm;
            }
          }
        }

        const standings = Array.from(byOwner.values())
          .sort(
            (a, b) =>
              b.verifiedCount - a.verifiedCount ||
              b.totalCount - a.totalCount ||
              b.cashEarned - a.cashEarned ||
              a.name.localeCompare(b.name)
          )
          .map(({ _ownerEmail, topCommission, ...pub }, idx) => ({
            rank: idx + 1,
            ...pub,
          }));

        const summary = standings.reduce(
          (acc, s) => {
            acc.totalReferred += s.totalCount;
            acc.totalVerified += s.verifiedCount;
            acc.totalCashEarned += s.cashEarned;
            if (s.totalCount > 0) acc.activeBringers += 1;
            return acc;
          },
          { totalReferred: 0, totalVerified: 0, totalCashEarned: 0, activeBringers: 0 }
        );

        return NextResponse.json(
          {
            success: true,
            standings,
            summary,
            updatedAt: new Date().toISOString(),
          },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      } catch (err) {
        return NextResponse.json(
          { success: false, message: err.message || 'Failed to load leaderboard.' },
          { status: 500 }
        );
      }
    }

    // MODE 00: Public Secretariat Lanyard Backside Bios + Highest-Commission Referral Codes (?mode=secretariatBios)
    if (mode === 'secretariatBios') {
      let bios = [];
      let topCodes = [];
      if (supabase) {
        try {
          const { data: rows } = await supabase
            .from('secretariat_roster')
            .select('full_name, email, allotted_role, onboarded, bio, avatar_url');
          bios = (rows || [])
            .filter((r) => String(r.email || '').trim())
            .map((r) => ({
              fullName: String(r.full_name || '').trim(),
              email: String(r.email || '').trim().toLowerCase(),
              allottedRole: String(r.allotted_role || 'Secretariat').trim(),
              onboarded: Boolean(r.onboarded),
              bio: String(r.bio || '').trim(),
              avatarUrl: String(r.avatar_url || '').trim(),
            }));
        } catch (_) {}
      }
      try {
        const { referralCodes: dbCodes } = await loadSiteSettingsRow();
        const allCodes = mergeCodesWithMemory(dbCodes).filter((c) => c && c.active !== false && c.code);
        // Group by ownerEmail / ownerName and pick the code with the highest cashCommission
        const byOwner = new Map();
        for (const c of allCodes) {
          const discount = Math.max(0, Math.min(SECRETARIAT_CASH_POOL, Number(c.discountAmount ?? 0)));
          const commission = Math.max(0, SECRETARIAT_CASH_POOL - discount);
          const key = String(c.ownerEmail || c.ownerName || c.code).trim().toLowerCase();
          const prev = byOwner.get(key);
          if (!prev || commission > prev.commission) {
            byOwner.set(key, {
              ownerEmail: String(c.ownerEmail || '').trim().toLowerCase(),
              ownerName: String(c.ownerName || '').trim(),
              code: normalizeCode(c.code),
              commission,
              discount,
            });
          }
        }
        topCodes = Array.from(byOwner.values());
      } catch (_) {}
      return NextResponse.json({ success: true, bios, topCodes }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // MODE 0B-NF: Northfield Host School Delegate Lookup (?northfieldEmail=...)
    if (rawNorthfieldEmail) {
      const email = rawNorthfieldEmail.trim().toLowerCase();
      let northfieldDelegate = null;
      if (supabase && email) {
        try {
          const { data: row } = await supabase
            .from('delegate_applications')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (row) {
            const rawId = row.reg_id || row.id || '';
            const shortId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(rawId))
              ? `RM-NF-${String(rawId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
              : String(rawId).replace(/^RM26-DEL-/i, 'RM-');
            northfieldDelegate = {
              id: row.id,
              regId: shortId,
              fullName: row.name || row.full_name || '',
              email: row.email || email,
              phone: row.phone || '',
              school: row.institute || row.school || 'Northfield International School',
              grade: row.grade || '',
              dob: row.dob || '',
              address: row.address || '',
              emergencyName: row.emergency_name || '',
              emergencyPhone: row.emergency_phone || '',
              experience: row.experience || '',
              transport: 'No (Host School — Northfield)',
              pref1Committee: row.pref1_committee || '',
              pref1Country: row.pref1_country || '',
              pref2Committee: row.pref2_committee || '',
              pref2Country: row.pref2_country || '',
              pref3Committee: row.pref3_committee || '',
              pref3Country: row.pref3_country || '',
              preferencesLocked: Boolean(String(row.allocated_committee || '').trim()),
              allocatedCommittee: row.allocated_committee || '',
              allocatedCountry: row.allocated_country || '',
              paymentUtr: row.payment_utr || '',
              paymentScreenshotUrl: row.payment_screenshot_url || '',
              status: row.status || 'PENDING',
              paymentStatus: String(row.payment_status || '').toUpperCase() === 'VERIFIED' ? 'VERIFIED' : 'PENDING_VERIFICATION',
              createdAt: row.created_at,
            };
          }
        } catch (_) {}
      }
      return NextResponse.json({
        success: true,
        found: Boolean(northfieldDelegate),
        northfieldDelegate,
      });
    }

    // MODE 0A: Acquired Lumen MUN Delegate Lookup (?lumenEmail=...)
    if (rawLumenEmail) {
      const email = rawLumenEmail.trim().toLowerCase();
      let lumenDelegate = null;
      if (supabase && email) {
        try {
          const { data: row } = await supabase
            .from('delegate_applications')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (row) {
            const rawId = row.reg_id || row.id || '';
            const shortId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(rawId))
              ? `RM-LMN-${String(rawId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
              : String(rawId).replace(/^RM26-DEL-/i, 'RM-');
            lumenDelegate = {
              id: row.id,
              regId: shortId,
              fullName: row.name || row.full_name || '',
              email: row.email || email,
              phone: row.phone || '',
              school: row.institute || row.school || '',
              grade: row.grade || '',
              dob: row.dob || '',
              address: row.address || '',
              emergencyName: row.emergency_name || '',
              emergencyPhone: row.emergency_phone || '',
              experience: row.experience || '',
              transport: 'No — Self Commute (Lumen Transfer)',
              pref1Committee: row.pref1_committee || '',
              pref1Country: row.pref1_country || '',
              pref2Committee: row.pref2_committee || '',
              pref2Country: row.pref2_country || '',
              pref3Committee: row.pref3_committee || '',
              pref3Country: row.pref3_country || '',
              preferencesUpdatedCount: Number(row.preferences_updated_count || 0),
              preferencesLocked: Number(row.preferences_updated_count || 0) >= 1,
              allocatedCommittee: row.allocated_committee || '',
              allocatedCountry: row.allocated_country || '',
              paymentUtr: row.payment_utr || '',
              paymentScreenshotUrl: row.payment_screenshot_url || '',
              status: row.status || 'PENDING',
              paymentStatus: String(row.payment_status || '').toUpperCase() === 'VERIFIED' ? 'VERIFIED' : 'PENDING_VERIFICATION',
              createdAt: row.created_at,
            };
          }
        } catch (_) { }
      }
      return NextResponse.json({
        success: true,
        found: Boolean(lumenDelegate),
        lumenDelegate,
      });
    }

    // MODE 0: Existing OC Member Profile Lookup (?ocEmail=...)
    if (rawOcEmail) {
      const email = rawOcEmail.trim().toLowerCase();
      let ocMember = null;
      if (supabase && email) {
        try {
          const { data: row } = await supabase
            .from('oc_applications')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (row) {
            ocMember = {
              id: row.id,
              appId: row.app_id || `RM-OC-${String(row.id).replace(/-/g, '').slice(0, 4).toUpperCase()}`,
              fullName: row.full_name || '',
              email: row.email || email,
              phone: row.phone || '',
              school: row.school || row.institute || '',
              grade: row.grade || '',
              dob: row.dob || '',
              department: row.allocated_department || row.department1 || 'Organizing Committee',
              feeTier: row.fee_tier || row.payment_tier || '',
              transport: row.transport_needed || row.transport || 'No',
              address: row.residential_address || row.address || '',
              instagram: row.instagram || '',
              emergencyName: row.emergency_name || '',
              emergencyPhone: row.emergency_phone || '',
              paymentUtr: row.payment_utr || '',
              paymentScreenshotUrl: row.payment_screenshot_url || '',
              status: row.status || 'Pending Approval',
              paymentStatus: row.payment_status || 'PENDING_VERIFICATION',
              createdAt: row.created_at,
            };
          }
        } catch (_) { }
      }

      const { baseFee: ocBaseFee, maxDiscount: ocMaxDiscount, referralCodes: ocDbCodes } = await loadSiteSettingsRow();
      const ocAllCodes = mergeCodesWithMemory(ocDbCodes);
      const myCodes = ocAllCodes.filter(
        (c) => String(c.ownerEmail || '').trim().toLowerCase() === email && c.active !== false
      );
      const ocStatusLower = String(ocMember?.status || '').toLowerCase();
      const isApproved =
        ADMIN_EMAILS.includes(email) ||
        ocStatusLower === 'approved' ||
        ocStatusLower === 'accepted' ||
        myCodes.length > 0;

      const allDelegates = await fetchAllDelegateRows();
      const myCodeSet = new Set(myCodes.map((c) => normalizeCode(c.code)));
      const codeMap = new Map(myCodes.map((c) => [normalizeCode(c.code), c]));
      const myReferrals = allDelegates
        .filter((d) => {
          const idUp = String(d.id || '').toUpperCase();
          return d.referralCode && myCodeSet.has(d.referralCode) && d.email !== email && !idUp.startsWith('RM-SOC-') && !idUp.startsWith('RM-LMN-') && !idUp.startsWith('RM-NF-');
        })
        .map((d) => {
          const cfg = codeMap.get(d.referralCode) || {};
          const { discount, commission, round } = computeReferralPayoutForDelegate(d, cfg);
          const verified = isRowVerified(d);
          return {
            ...d,
            round,
            discountGiven: discount,
            cashEarned: commission,
            verified,
          };
        });
      const verifiedRefs = myReferrals.filter((r) => r.verified);
      const pendingRefs = myReferrals.filter((r) => !r.verified);

      return NextResponse.json(
        {
          success: true,
          found: Boolean(ocMember),
          isApproved,
          ocMember,
          baseFee: ocBaseFee,
          maxDiscount: ocMaxDiscount,
          cashPoolPerReferral: SECRETARIAT_CASH_POOL,
          myCodes,
          stats: {
            totalReferrals: myReferrals.length,
            verifiedCount: verifiedRefs.length,
            pendingCount: pendingRefs.length,
            totalVerifiedCash: verifiedRefs.reduce((s, r) => s + r.cashEarned, 0),
            totalPendingCash: pendingRefs.reduce((s, r) => s + r.cashEarned, 0),
          },
          referrals: myReferrals,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const { baseFee, maxDiscount, flashSale, referralCodes: dbCodes } = await loadSiteSettingsRow();
    const allCodes = mergeCodesWithMemory(dbCodes);

    // MODE 1: Live Referral Code Validation (?code=RES-0813 or ?code=SEC-BHAVESH or ?code=IRIDAINVITE&track=socials)
    const track = (searchParams.get('track') || '').trim().toLowerCase();
    if (rawCode) {
      // 24-Hr Flash Sale: disable referral codes for Delegate track only (keep Socials track active)
      if (track !== 'socials' && flashSale?.disableDelegateReferrals) {
        return NextResponse.json(
          {
            valid: false,
            disabled: true,
            flashSaleActive: true,
            flashSaleEndsAt: flashSale.endsAt,
            baseFee,
            maxDiscount: 0,
            finalFee: baseFee,
            message: `Delegate passes are flat ₹${baseFee.toLocaleString('en-IN')} — referral codes are currently disabled.`,
          },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }
      const code = normalizeCode(rawCode);
      if (!code || code.length < 3) {
        return NextResponse.json({ valid: false, message: 'Referral code not recognized', baseFee, maxDiscount, finalFee: track === 'socials' ? 499 : baseFee });
      }

      // 1A. Check Admin, Socials Invite & Secretariat custom codes in system_settings.referral_codes
      const customMatch = allCodes.find((c) => normalizeCode(c.code) === code && c.active !== false);
      if (customMatch) {
        const isSocialsTrack = track === 'socials' || customMatch.type === 'SOCIALS_INVITE';
        if (isSocialsTrack) {
          return NextResponse.json({
            valid: true,
            code,
            type: 'SOCIALS_INVITE',
            ownerName: customMatch.ownerName || customMatch.label || 'Resolve MUN Partner',
            baseFee: track === 'socials' ? 499 : baseFee,
            discountAmount: 0,
            cashCommission: 0,
            finalFee: track === 'socials' ? 499 : baseFee,
            message:
              track === 'socials'
                ? `✓ Invite code ${code} verified (${customMatch.ownerName || 'Resolve Partner'} · ₹499 Socials Pass, no discount)`
                : `✓ Partner code ${code} applied (${customMatch.ownerName || 'Resolve Partner'}) — Pay ₹${baseFee.toLocaleString('en-IN')}`,
          }, { headers: { 'Cache-Control': 'no-store' } });
        }
        const rawDiscountVal =
          customMatch.discountAmount !== undefined
            ? Number(customMatch.discountAmount)
            : customMatch.finalFee !== undefined && customMatch.finalFee !== ''
              ? baseFee - Number(customMatch.finalFee)
              : 0;
        const discount = Math.max(
          0,
          Math.min(maxDiscount, baseFee, Number(rawDiscountVal) || 0)
        );
        const finalFee = Math.max(0, baseFee - discount);
        const isSecretariat = customMatch.type === 'SECRETARIAT_CASH' || Boolean(customMatch.ownerEmail);
        const cashCommission = isSecretariat
          ? Math.max(0, SECRETARIAT_CASH_POOL - discount)
          : 0;

        return NextResponse.json({
          valid: true,
          code,
          type: isSecretariat ? 'SECRETARIAT_CASH' : 'PROMO',
          ownerName: customMatch.ownerName || customMatch.label || 'Resolve MUN Secretariat',
          baseFee,
          discountAmount: discount,
          cashCommission,
          finalFee,
          message:
            discount > 0
              ? `✓ Valid referral code (${customMatch.ownerName || 'Secretariat'}) — ₹${discount.toLocaleString('en-IN')} OFF · Pay ₹${finalFee.toLocaleString('en-IN')}`
              : `✓ Valid referral code (${customMatch.ownerName || 'Secretariat'}) applied — Pay ₹${finalFee.toLocaleString('en-IN')}`,
        }, { headers: { 'Cache-Control': 'no-store' } });
      }

      // 1B. Check all registered delegates' personal RES-XXXX (and CPN-XXXX alias) codes
      const normalizedDelCode = code.startsWith('CPN-') ? code.replace(/^CPN-/, 'RES-') : code;
      const delegates = await fetchAllDelegateRows();
      const matchedDelegate = delegates.find((d) => {
        const candidates = new Set([
          normalizeCode(getDelegateReferralCode(d.id, d.email)),
          d.rawRegId ? normalizeCode(getDelegateReferralCode(d.rawRegId, d.email)) : '',
          d.rawUuid ? normalizeCode(getDelegateReferralCode(d.rawUuid, d.email)) : '',
          d.rawUuid ? normalizeCode(`RES-${d.rawUuid.replace(/-/g, '').slice(0, 4)}`) : '',
          normalizeCode(getDelegateReferralCode('', d.email)),
        ]);
        return candidates.has(normalizedDelCode);
      });
      if (matchedDelegate) {
        return NextResponse.json({
          valid: true,
          code,
          type: 'DELEGATE_RES',
          ownerName: matchedDelegate.name,
          baseFee,
          discountAmount: 0,
          resPointsForReferrer: RES_POINTS_PER_REFERRAL,
          resPointsForDelegate: RES_POINTS_PER_REFERRAL,
          finalFee: baseFee,
          message: `✓ Valid Delegate Referral (${matchedDelegate.name}) — +${RES_POINTS_PER_REFERRAL} RES Points to BOTH you & ${matchedDelegate.name}! · Pay ₹${baseFee.toLocaleString('en-IN')}`,
        }, { headers: { 'Cache-Control': 'no-store' } });
      }

      // 1C. Check legacy partner / ambassador codes (respecting maxDiscount floor)
      if (LEGACY_PARTNER_CODES[code]) {
        const minAllowedFee = Math.max(0, baseFee - maxDiscount);
        const finalFee = Math.max(minAllowedFee, Math.min(baseFee, Number(LEGACY_PARTNER_CODES[code])));
        const discount = Math.max(0, baseFee - finalFee);
        return NextResponse.json({
          valid: true,
          code,
          type: 'PARTNER_CODE',
          ownerName: 'Resolve MUN Ambassador',
          baseFee,
          discountAmount: discount,
          finalFee,
          message:
            discount > 0
              ? `✓ Valid referral code applied — ₹${discount.toLocaleString('en-IN')} OFF · Pay ₹${finalFee.toLocaleString('en-IN')}`
              : `✓ Valid referral code applied — Pay ₹${finalFee.toLocaleString('en-IN')}`,
        }, { headers: { 'Cache-Control': 'no-store' } });
      }

      return NextResponse.json({
        valid: false,
        code,
        baseFee,
        finalFee: baseFee,
        message: 'Referral code not recognized',
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // MODE 2: Secretariat Cash Dashboard Stats (?email=...)
    if (rawEmail) {
      const email = rawEmail.trim().toLowerCase();
      let isSecretariat = ADMIN_EMAILS.includes(email);
      let memberName = '';
      let memberRole = isSecretariat ? 'Secretariat / Admin' : '';
      let rosterMember = null;
      let needsOnboarding = false;
      let pendingApproval = false;

      if (supabase) {
        const [rosterRes, secRes, ocRes] = await Promise.allSettled([
          supabase.from('secretariat_roster').select('*').ilike('email', email).limit(1).maybeSingle(),
          supabase.from('secretariat_applications').select('full_name, email, position, status').ilike('email', email).limit(1).maybeSingle(),
          supabase.from('oc_applications').select('full_name, email, allocated_department, status').ilike('email', email).limit(1).maybeSingle(),
        ]);
        const rRow = rosterRes.status === 'fulfilled' ? rosterRes.value.data : null;
        const secRow = secRes.status === 'fulfilled' ? secRes.value.data : null;
        const ocRow = ocRes.status === 'fulfilled' ? ocRes.value.data : null;

        if (rRow) {
          isSecretariat = true;
          rosterMember = {
            id: rRow.id,
            email: rRow.email,
            fullName: rRow.full_name || '',
            allottedRole: rRow.allotted_role || 'Secretariat Member',
            department: rRow.department || '',
            phone: rRow.phone || '',
            school: rRow.school || '',
            grade: rRow.grade || '',
            upiId: rRow.upi_id || '',
            instagram: rRow.instagram || '',
            bio: rRow.bio || '',
            avatarUrl: rRow.avatar_url || '',
            onboarded: Boolean(rRow.onboarded),
            onboardedAt: rRow.onboarded_at || null,
          };
          memberName = rRow.full_name || memberName;
          memberRole = rRow.allotted_role || 'Secretariat Member';
          const hasSubmittedProfile = Boolean(rRow.phone || rRow.school || rRow.upi_id);
          if (rRow.onboarded || ADMIN_EMAILS.includes(email)) {
            needsOnboarding = false;
            pendingApproval = false;
          } else if (hasSubmittedProfile) {
            needsOnboarding = false;
            pendingApproval = true;
          } else {
            needsOnboarding = true;
            pendingApproval = false;
          }
        } else if (secRow) {
          isSecretariat = true;
          memberName = secRow.full_name || memberName;
          memberRole = secRow.position || 'Secretariat';
          const approved = String(secRow.status || '').toLowerCase() === 'accepted' || String(secRow.status || '').toLowerCase() === 'approved';
          needsOnboarding = false;
          pendingApproval = !approved && !ADMIN_EMAILS.includes(email);
        } else {
          // Anyone with the /secretariat group link can submit their profile for admin approval
          isSecretariat = true;
          needsOnboarding = !ADMIN_EMAILS.includes(email);
        }
      }

      const myCodes = allCodes.filter(
        (c) => String(c.ownerEmail || '').trim().toLowerCase() === email && c.active !== false
      );

      // Also check if user already has a code registered -> grants Secretariat dashboard access
      if (myCodes.length > 0) isSecretariat = true;

      const delegates = await fetchAllDelegateRows();
      const myCodeSet = new Set(myCodes.map((c) => normalizeCode(c.code)));
      const codeMap = new Map(myCodes.map((c) => [normalizeCode(c.code), c]));

      const myReferrals = delegates
        .filter((d) => {
          const idUp = String(d.id || '').toUpperCase();
          return d.referralCode && myCodeSet.has(d.referralCode) && d.email !== email && !idUp.startsWith('RM-SOC-') && !idUp.startsWith('RM-LMN-') && !idUp.startsWith('RM-NF-');
        })
        .map((d) => {
          const cfg = codeMap.get(d.referralCode) || {};
          const { discount, commission, round } = computeReferralPayoutForDelegate(d, cfg);
          const verified = isRowVerified(d);
          return {
            ...d,
            round,
            discountGiven: discount,
            cashEarned: commission,
            verified,
          };
        });

      const verifiedReferrals = myReferrals.filter((r) => r.verified);
      const pendingReferrals = myReferrals.filter((r) => !r.verified);
      const totalVerifiedCash = verifiedReferrals.reduce((sum, r) => sum + r.cashEarned, 0);
      const totalPendingCash = pendingReferrals.reduce((sum, r) => sum + r.cashEarned, 0);

      return NextResponse.json({
        success: true,
        authorized: isSecretariat,
        needsOnboarding,
        pendingApproval,
        rosterMember,
        memberName,
        memberRole: memberRole || 'Secretariat',
        baseFee,
        maxDiscount,
        cashPoolPerReferral: SECRETARIAT_CASH_POOL,
        myCodes,
        stats: {
          totalReferrals: myReferrals.length,
          verifiedCount: verifiedReferrals.length,
          pendingCount: pendingReferrals.length,
          totalVerifiedCash,
          totalPendingCash,
        },
        referrals: myReferrals,
      });
    }

    return NextResponse.json({ success: true, baseFee, maxDiscount, cashPoolPerReferral: SECRETARIAT_CASH_POOL, codes: allCodes });
  } catch (err) {
    return NextResponse.json({ valid: false, success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'referrals_post', limit: 25, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const body = await request.json();
    const action = String(body.action || 'UPSERT_SECRETARIAT_CODE').toUpperCase();

    if (action === 'UPSERT_SECRETARIAT_CODE') {
      const email = String(body.email || '').trim().toLowerCase();
      const ownerName = String(body.ownerName || body.name || 'Secretariat Member').trim();
      const code = normalizeCode(body.code);
      const rawDiscount = Number(body.discountAmount ?? 0);

      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      // Enforce Secretariat or OC approval gate server-side
      if (supabase && !ADMIN_EMAILS.includes(email)) {
        const [rosterRes, ocRes] = await Promise.allSettled([
          supabase.from('secretariat_roster').select('onboarded').ilike('email', email).limit(1).maybeSingle(),
          supabase.from('oc_applications').select('status').ilike('email', email).limit(1).maybeSingle(),
        ]);
        const rosterApproved = Boolean(rosterRes.status === 'fulfilled' && rosterRes.value.data?.onboarded);
        const ocStatus = String(ocRes.status === 'fulfilled' ? ocRes.value.data?.status || '' : '').toLowerCase();
        const ocApproved = ocStatus === 'approved' || ocStatus === 'accepted';
        if (!rosterApproved && !ocApproved) {
          return NextResponse.json(
            { success: false, message: 'Your Secretariat / OC profile is pending Admin approval before you can create referral codes.' },
            { status: 403 }
          );
        }
      }
      if (!code || code.length < 3 || code.length > 20) {
        return NextResponse.json(
          { success: false, message: 'Referral code must be 3–20 letters/numbers (e.g. SEC-BHAVESH or BHAVESH100).' },
          { status: 400 }
        );
      }
      const { row, baseFee, maxDiscount, referralCodes: dbCodes } = await loadSiteSettingsRow();
      const effectiveMaxDiscount = Math.min(SECRETARIAT_CASH_POOL, maxDiscount);
      if (Number.isNaN(rawDiscount) || rawDiscount < 0 || rawDiscount > effectiveMaxDiscount) {
        return NextResponse.json(
          { success: false, message: `Discount must be between ₹0 and ₹${effectiveMaxDiscount}.` },
          { status: 400 }
        );
      }

      const discountAmount = Math.round(rawDiscount);
      const cashCommission = SECRETARIAT_CASH_POOL - discountAmount;
      const finalFee = Math.max(0, baseFee - discountAmount);

      const allCodes = mergeCodesWithMemory(dbCodes);
      const conflict = allCodes.find(
        (c) =>
          normalizeCode(c.code) === code &&
          c.ownerEmail &&
          String(c.ownerEmail).trim().toLowerCase() !== email
      );
      if (conflict) {
        return NextResponse.json(
          { success: false, message: `Code "${code}" is already taken by another Secretariat member.` },
          { status: 409 }
        );
      }

      const roleTag = String(body.memberType || '').toUpperCase() === 'OC' ? 'OC' : 'Secretariat';
      const entry = {
        code,
        type: 'SECRETARIAT_CASH',
        ownerEmail: email,
        ownerName,
        label: `${ownerName} (${roleTag})`,
        discountAmount,
        cashCommission,
        finalFee,
        active: true,
        updatedAt: new Date().toISOString(),
      };

      const filtered = allCodes.filter((c) => normalizeCode(c.code) !== code);
      const updated = [entry, ...filtered];
      memorySecretariatCodes.set(code, entry);

      await saveReferralCodesToSettings(row, updated);

      // Ensure Secretariat/Admin code owners always appear in the Admin Secretariat Roster table
      if (supabase && roleTag === 'Secretariat') {
        try {
          const { data: exRoster } = await supabase
            .from('secretariat_roster')
            .select('id')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (!exRoster?.id) {
            const nowIso = new Date().toISOString();
            await supabase.from('secretariat_roster').upsert(
              {
                email,
                full_name: ownerName,
                allotted_role: ADMIN_EMAILS.includes(email) ? 'Secretariat / Admin' : 'Secretariat Member',
                onboarded: true,
                onboarded_at: nowIso,
                updated_at: nowIso,
              },
              { onConflict: 'email' }
            );
          }
        } catch (_) {}
      }

      return NextResponse.json({
        success: true,
        code: entry,
        message: `Code ${code} saved! Delegates pay ₹${finalFee.toLocaleString('en-IN')} (₹${discountAmount} off) · You earn ₹${cashCommission} cash per verified signup.`,
      });
    }

    if (action === 'COMPLETE_SECRETARIAT_ONBOARDING') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      const fullName = String(body.fullName || '').trim();
      const allottedRole = String(body.allottedRole || 'Secretariat Member').trim();
      const phone = String(body.phone || '').trim();
      const school = String(body.school || '').trim();
      const grade = String(body.grade || '').trim();
      const upiId = String(body.upiId || '').trim();
      const instagram = String(body.instagram || '').trim();

      if (!fullName || !phone || !school || !allottedRole) {
        return NextResponse.json(
          { success: false, message: 'Full Name, Allotted Role, Phone, and School/Institution are required.' },
          { status: 400 }
        );
      }

      const isAdminEmail = ADMIN_EMAILS.includes(email);
      let isAlreadyApproved = isAdminEmail;
      if (supabase) {
        const nowIso = new Date().toISOString();
        try {
          const { data: exRoster } = await supabase
            .from('secretariat_roster')
            .select('onboarded')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (exRoster?.onboarded) isAlreadyApproved = true;
        } catch (_) { }

        const { error } = await supabase
          .from('secretariat_roster')
          .upsert(
            {
              email,
              full_name: fullName,
              allotted_role: allottedRole,
              phone,
              school,
              grade,
              upi_id: upiId,
              instagram,
              onboarded: isAlreadyApproved,
              onboarded_at: isAlreadyApproved ? nowIso : null,
              updated_at: nowIso,
            },
            { onConflict: 'email' }
          );
        if (error) {
          return NextResponse.json({ success: false, message: error.message }, { status: 500 });
        }

        // Also mirror into `secretariat_applications` as Pending Approval until admin approves
        try {
          const { data: exSec } = await supabase
            .from('secretariat_applications')
            .select('id, status')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          const secPayload = {
            full_name: fullName,
            email,
            phone,
            school_college: school,
            institute: school,
            grade,
            instagram,
            position: allottedRole,
            allocated_role: allottedRole,
            status: isAlreadyApproved ? 'Accepted' : 'Pending Approval',
          };
          if (exSec?.id) {
            await supabase.from('secretariat_applications').update(secPayload).eq('id', exSec.id);
          } else {
            await supabase.from('secretariat_applications').insert([
              {
                ...secPayload,
                app_id: `RM-SEC-${Math.floor(1000 + Math.random() * 9000)}`,
              },
            ]);
          }
        } catch (_) { }
      }

      // Mirror to Google Apps Script Sheet
      const appsUrl = process.env.NEXT_PUBLIC_GOOGLE_APP_SCRIPT_URL;
      if (appsUrl) {
        fetch(appsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'SUBMIT_SECRETARIAT',
            fullName,
            email,
            phone,
            schoolCollege: school,
            grade,
            instagram,
            position: allottedRole,
            upiId,
            status: isAlreadyApproved ? 'Accepted' : 'Pending Approval',
          }),
        }).catch(() => { });
      }

      // Send "Waiting for Approval" email to Secretariat member + CC Resolve
      if (!isAlreadyApproved) {
        await sendTransactionalEmail({
          to: email,
          cc: RESOLVE_CC_EMAIL,
          name: fullName,
          subject: `Secretariat Profile Submitted — Waiting for Approval | Resolve MUN 2.0`,
          eyebrow: 'Secretariat Onboarding · Pending Approval',
          title: 'Profile Received — Waiting for Admin Approval',
          text:
            `We have received your Resolve MUN 2.0 Secretariat onboarding details (${allottedRole}).\n\n` +
            `Your profile is currently waiting for Admin approval. Once approved, you will receive a confirmation email and your ₹300 Referral Cash Dashboard will unlock at https://resolvemun.in/secretariat.\n\n` +
            `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
            `Resolve MUN 2.0 Secretariat`,
          ctaLabel: 'Open Secretariat Portal',
          ctaUrl: 'https://resolvemun.in/secretariat',
          highlightBox: {
            label: 'Submitted Role · Status',
            value: `${allottedRole} · Waiting for Admin Approval`,
          },
        }).catch(() => {});
      }

      return NextResponse.json({
        success: true,
        pendingApproval: !isAlreadyApproved,
        message: isAlreadyApproved
          ? 'Secretariat profile saved! Your referral code dashboard is active.'
          : 'Secretariat profile submitted! Awaiting Admin approval to unlock your referral dashboard.',
      });
    }

    if (action === 'UPDATE_SECRETARIAT_BIO') {
      const email = String(body.email || '').trim().toLowerCase();
      const bio = body.bio !== undefined ? String(body.bio || '').trim().slice(0, 200) : undefined;
      const fullName = String(body.fullName || '').trim();
      const allottedRole = String(body.allottedRole || '').trim();
      const rawAvatarUrl = String(body.avatarUrl || '').trim();
      const avatarBase64 = String(body.avatarBase64 || '').trim();
      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      if (!bio && !rawAvatarUrl && !avatarBase64 && !fullName && !allottedRole) {
        return NextResponse.json({ success: false, message: 'Please update at least one field.' }, { status: 400 });
      }
      let finalAvatarUrl = '';
      if (avatarBase64.startsWith('data:')) {
        finalAvatarUrl = await uploadBase64ProofToStorage(
          avatarBase64,
          'secretariat-avatars',
          `${email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '') || 'SEC'}_${Date.now()}`
        );
        if (!finalAvatarUrl) {
          return NextResponse.json(
            { success: false, message: 'Could not upload photo to storage. Please try a smaller JPG/PNG image.' },
            { status: 500 }
          );
        }
      } else if (rawAvatarUrl.startsWith('http')) {
        finalAvatarUrl = rawAvatarUrl;
      }
      if (supabase) {
        const nowIso = new Date().toISOString();
        const { data: ex } = await supabase
          .from('secretariat_roster')
          .select('id, bio, avatar_url, full_name, allotted_role')
          .ilike('email', email)
          .limit(1)
          .maybeSingle();
        const patch = { updated_at: nowIso };
        if (fullName) patch.full_name = fullName;
        if (allottedRole) patch.allotted_role = allottedRole;
        if (bio !== undefined && bio !== '') patch.bio = bio;
        if (finalAvatarUrl) patch.avatar_url = finalAvatarUrl;
        if (ex?.id) {
          const { error: updErr } = await supabase
            .from('secretariat_roster')
            .update(patch)
            .eq('id', ex.id);
          if (updErr) return NextResponse.json({ success: false, message: updErr.message }, { status: 500 });
        } else {
          const { error: insErr } = await supabase.from('secretariat_roster').insert([
            {
              email,
              full_name: fullName || email.split('@')[0],
              allotted_role: allottedRole || 'Secretariat Member',
              bio: bio || '',
              avatar_url: finalAvatarUrl || '',
              onboarded: true,
              updated_at: nowIso,
            },
          ]);
          if (insErr) return NextResponse.json({ success: false, message: insErr.message }, { status: 500 });
        }
      }
      return NextResponse.json({
        success: true,
        fullName,
        allottedRole,
        bio: bio ?? '',
        avatarUrl: finalAvatarUrl || rawAvatarUrl || '',
        message: 'Badge & ID card updated! Your changes are now live on the website and printable ID cards.',
      });
    }

    if (action === 'COMPLETE_OC_ONBOARDING') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      const school = String(body.school || '').trim();
      const grade = String(body.grade || '').trim();
      const dob = String(body.dob || '').trim();
      const department = String(body.department || 'Organizing Committee').trim();
      const feeTier = String(body.feeTier || body.payment_tier || '').trim();
      const feeTierLower = feeTier.toLowerCase();
      if (!feeTier || feeTierLower.includes('later') || feeTierLower.includes('exempt')) {
        return NextResponse.json(
          { success: false, message: 'Please choose an OC plan (₹1,500, ₹1,000, or ₹750) and complete UPI payment.' },
          { status: 400 }
        );
      }
      // Transport is ONLY available on the ₹1,500 Full Plan
      const isFullPlanWithTransport =
        (feeTierLower.includes('1500') || feeTierLower.includes('1,500')) &&
        !feeTierLower.includes('excluded') &&
        !feeTierLower.includes('no transport');
      const transport = isFullPlanWithTransport ? 'Yes' : 'No';
      const address = String(body.address || '').trim();
      const instagram = String(body.instagram || '').trim();
      const emergencyName = String(body.emergencyName || '').trim();
      const emergencyPhone = String(body.emergencyPhone || '').trim();
      const paymentUtr = String(body.paymentUtr || '').trim();
      const paymentScreenshotUrl = String(body.paymentScreenshotUrl || '').trim();
      const paymentScreenshotBase64 = String(body.paymentScreenshotBase64 || '').trim();

      if (!paymentUtr || paymentUtr.replace(/[^a-zA-Z0-9]/g, '').length < 6 || /^pay_?later$/i.test(paymentUtr)) {
        return NextResponse.json(
          { success: false, message: 'A valid UPI UTR / Transaction ID is required for your selected OC plan.' },
          { status: 400 }
        );
      }

      if (!fullName || !phone || !school || !department || !emergencyName || !emergencyPhone) {
        return NextResponse.json(
          { success: false, message: 'Full Name, Phone, Parent/Guardian Name, Emergency Phone, School/Institution, and Department are required.' },
          { status: 400 }
        );
      }

      const cleanOcPh = phone.replace(/\D/g, '').slice(-10);
      const cleanOcEmg = emergencyPhone.replace(/\D/g, '').slice(-10);
      if (cleanOcPh && cleanOcEmg && cleanOcPh === cleanOcEmg) {
        return NextResponse.json(
          { success: false, message: "Parent / Emergency phone cannot be the same as your own phone number." },
          { status: 400 }
        );
      }

      let savedAppId = `RM-OC-${Math.floor(1000 + Math.random() * 9000)}`;
      if (supabase) {
        try {
          const { data: existing } = await supabase
            .from('oc_applications')
            .select('id, app_id, status, payment_status, payment_screenshot_url')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();

          if (existing?.app_id) {
            savedAppId = String(existing.app_id).replace(/^RM26-OC-/i, 'RM-OC-');
          }

          const alreadyApproved =
            String(existing?.status || '').toLowerCase() === 'approved' ||
            String(existing?.status || '').toLowerCase() === 'accepted';

          let finalOcProofUrl = paymentScreenshotUrl || existing?.payment_screenshot_url || '';
          if (!finalOcProofUrl && paymentScreenshotBase64) {
            finalOcProofUrl = await uploadBase64ProofToStorage(paymentScreenshotBase64, 'oc-payments', savedAppId);
          }

          const ocPayload = {
            app_id: savedAppId,
            full_name: fullName,
            email,
            phone,
            school,
            institute: school,
            grade,
            dob,
            department1: department,
            allocated_department: department,
            transport_needed: transport,
            transport,
            residential_address: address,
            address,
            instagram,
            payment_tier: feeTier,
            fee_tier: feeTier,
            payment_utr: paymentUtr || (feeTier.toLowerCase().includes('later') ? 'PAY_LATER' : 'PENDING'),
            payment_screenshot_url: finalOcProofUrl,
            payment_status: alreadyApproved ? 'VERIFIED' : 'PENDING_VERIFICATION',
            status: alreadyApproved ? 'Approved' : 'Pending Approval',
            additional_info: emergencyName || emergencyPhone ? `Parent: ${emergencyName} (${emergencyPhone})` : '',
          };

          if (existing?.id) {
            const { error: updErr } = await supabase
              .from('oc_applications')
              .update(ocPayload)
              .eq('id', existing.id);
            if (updErr) return NextResponse.json({ success: false, message: updErr.message }, { status: 500 });
          } else {
            const { error: insErr } = await supabase
              .from('oc_applications')
              .insert([ocPayload]);
            if (insErr) return NextResponse.json({ success: false, message: insErr.message }, { status: 500 });
          }
        } catch (err) {
          return NextResponse.json({ success: false, message: err.message }, { status: 500 });
        }
      }

      // Mirror to Google Apps Script (archives screenshot in Drive & logs to Sheet)
      const appsUrl = process.env.NEXT_PUBLIC_GOOGLE_APP_SCRIPT_URL;
      if (appsUrl) {
        fetch(appsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'SUBMIT_OC',
            appId: savedAppId,
            fullName,
            email,
            phone,
            emergencyName,
            emergencyPhone,
            school,
            grade,
            dob,
            department,
            address,
            instagram,
            transport,
            feeTier,
            payment_tier: feeTier,
            payment_utr: paymentUtr || 'PENDING',
            payment_screenshot_link: paymentScreenshotUrl || paymentScreenshotBase64,
            paymentScreenshotBase64,
            screenshotName: body.screenshotName || `OC_Payment_${savedAppId}.png`,
          }),
        }).catch(() => { });
      }

      // Send "Waiting for Approval" email to OC member + CC Resolve
      await sendTransactionalEmail({
        to: email,
        cc: RESOLVE_CC_EMAIL,
        name: fullName,
        subject: `OC Onboarding Received — Waiting for Admin Approval [${savedAppId}]`,
        eyebrow: 'Organizing Committee · Pending Approval',
        title: 'OC Profile Received — Waiting for Approval',
        text:
          `We have received your Resolve MUN 2.0 Organizing Committee (OC) profile.\n\n` +
          `Application ID: ${savedAppId}\nDepartment: ${department}\nSelected Plan: ${feeTier}\nUTR: ${paymentUtr || 'Pending / Pay Later'}\n\n` +
          `Your profile and payment proof are waiting for Admin approval. Once approved, you will receive an approval email and your OC Pass & ₹300 Referral Cash Dashboard will unlock at https://resolvemun.in/oc.\n\n` +
          `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
          `Resolve MUN 2.0 Secretariat`,
        ctaLabel: 'Open OC Portal',
        ctaUrl: 'https://resolvemun.in/oc',
        highlightBox: {
          label: `OC Profile · ${savedAppId}`,
          value: `${department} · ${feeTier} · Waiting for Approval`,
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        appId: savedAppId,
        message: 'OC Profile & payment proof submitted! Awaiting Secretariat approval.',
      });
    }

    if (action === 'UPLOAD_OC_PAYMENT_PROOF') {
      const email = String(body.email || '').trim().toLowerCase();
      const paymentUtr = String(body.paymentUtr || '').trim();
      const paymentScreenshotUrl = String(body.paymentScreenshotUrl || '').trim();
      const paymentScreenshotBase64 = String(body.paymentScreenshotBase64 || '').trim();

      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid email is required.' }, { status: 400 });
      }
      if (!paymentScreenshotUrl && !paymentScreenshotBase64) {
        return NextResponse.json({ success: false, message: 'Please attach a payment screenshot.' }, { status: 400 });
      }

      let finalProofUrl = paymentScreenshotUrl;
      if (!finalProofUrl && paymentScreenshotBase64) {
        finalProofUrl = await uploadBase64ProofToStorage(paymentScreenshotBase64, 'oc-payments', `OC_${Date.now()}`);
      }

      if (supabase) {
        const patch = {
          payment_screenshot_url: finalProofUrl || paymentScreenshotBase64,
        };
        if (paymentUtr) patch.payment_utr = paymentUtr;
        const { error } = await supabase.from('oc_applications').update(patch).ilike('email', email);
        if (error) {
          return NextResponse.json({ success: false, message: error.message }, { status: 500 });
        }
      }

      return NextResponse.json({
        success: true,
        paymentScreenshotUrl: finalProofUrl,
        message: 'Payment screenshot & UTR attached to your OC profile!',
      });
    }

    if (action === 'COMPLETE_LUMEN_ONBOARDING') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      const school = String(body.school || '').trim();
      const grade = String(body.grade || '').trim();
      const dob = String(body.dob || '').trim();
      const address = String(body.address || '').trim();
      const emergencyName = String(body.emergencyName || '').trim();
      const emergencyPhone = String(body.emergencyPhone || '').trim();
      const experience = String(body.experience || 'First Timer / N/A').trim();
      const pref1Committee = String(body.pref1Committee || '').trim();
      const pref1Country = String(body.pref1Country || '').trim();
      const pref2Committee = String(body.pref2Committee || '').trim();
      const pref2Country = String(body.pref2Country || '').trim();
      const pref3Committee = String(body.pref3Committee || '').trim();
      const pref3Country = String(body.pref3Country || '').trim();

      if (!fullName || !phone || !school || !grade || !dob || !pref1Committee || !pref2Committee || !pref3Committee) {
        return NextResponse.json(
          {
            success: false,
            message: 'Please complete your Personal Details, DOB, and all 3 Committee Preferences.',
          },
          { status: 400 }
        );
      }

      const cleanDelPhone = phone.replace(/\D/g, '').slice(-10);
      const cleanEmgPhone = emergencyPhone.replace(/\D/g, '').slice(-10);
      if (cleanDelPhone && cleanEmgPhone && cleanDelPhone === cleanEmgPhone) {
        return NextResponse.json(
          {
            success: false,
            message: "Parent / Emergency contact number cannot be the same as the delegate's phone number.",
          },
          { status: 400 }
        );
      }

      let savedRegId = `RM-LMN-${Math.floor(1000 + Math.random() * 9000)}`;
      if (supabase) {
        try {
          const { data: existing } = await supabase
            .from('delegate_applications')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();

          if (existing?.reg_id) {
            savedRegId = String(existing.reg_id).startsWith('RM-LMN-')
              ? existing.reg_id
              : `RM-LMN-${String(existing.reg_id).replace(/[^0-9A-Z]/gi, '').slice(-4) || Math.floor(1000 + Math.random() * 9000)}`;
          }

          const currentPrefCount = Number(existing?.preferences_updated_count || 0);
          const isChangingPrefs =
            existing &&
            existing.pref1_committee &&
            (pref1Committee !== (existing.pref1_committee || '') ||
              pref1Country !== (existing.pref1_country || '') ||
              pref2Committee !== (existing.pref2_committee || '') ||
              pref2Country !== (existing.pref2_country || '') ||
              pref3Committee !== (existing.pref3_committee || '') ||
              pref3Country !== (existing.pref3_country || ''));

          if (isChangingPrefs && currentPrefCount >= 1) {
            return NextResponse.json(
              {
                success: false,
                preferencesLocked: true,
                message: 'Committee and portfolio preferences can only be changed once. Your one-time preference edit has already been used.',
              },
              { status: 403 }
            );
          }

          const paymentUtr = String(body.paymentUtr || '').trim() || 'LUMEN-ACQUIRED';
          let paymentScreenshotUrl = String(body.paymentScreenshotUrl || '').trim() || existing?.payment_screenshot_url || '';
          const paymentScreenshotBase64 = String(body.paymentScreenshotBase64 || '').trim();
          if (!paymentScreenshotUrl && paymentScreenshotBase64) {
            paymentScreenshotUrl = await uploadBase64ProofToStorage(paymentScreenshotBase64, 'payment-proofs', savedRegId);
          }
          const alreadyVerified = String(existing?.payment_status || '').toUpperCase() === 'VERIFIED';

          const lumenPayload = {
            reg_id: savedRegId,
            name: fullName,
            email,
            phone,
            institute: school,
            grade,
            dob,
            address,
            emergency_name: emergencyName,
            emergency_phone: emergencyPhone,
            experience,
            transport: 'No (Lumen Transfer)',
            pref1_committee: isChangingPrefs && currentPrefCount >= 1 ? existing.pref1_committee : pref1Committee,
            pref1_country: isChangingPrefs && currentPrefCount >= 1 ? existing.pref1_country : pref1Country,
            pref2_committee: isChangingPrefs && currentPrefCount >= 1 ? existing.pref2_committee : pref2Committee,
            pref2_country: isChangingPrefs && currentPrefCount >= 1 ? existing.pref2_country : pref2Country,
            pref3_committee: isChangingPrefs && currentPrefCount >= 1 ? existing.pref3_committee : pref3Committee,
            pref3_country: isChangingPrefs && currentPrefCount >= 1 ? existing.pref3_country : pref3Country,
            preferences_updated_count: isChangingPrefs ? 1 : currentPrefCount,
            registration_fee: 0,
            payment_utr: paymentUtr,
            payment_screenshot_url: paymentScreenshotUrl,
            referral: 'LUMEN-MUN',
            payment_status: alreadyVerified ? 'VERIFIED' : 'PENDING_VERIFICATION',
            status: alreadyVerified ? (existing?.allocated_committee ? 'ALLOTTED' : 'Confirmed') : 'PENDING',
            additional_info: body.liabilityAccepted ? 'LUMEN_ACQUIRED | LIABILITY_ACCEPTED' : 'LUMEN_ACQUIRED',
            updated_at: new Date().toISOString(),
          };

          if (existing?.id) {
            const { error: updErr } = await supabase
              .from('delegate_applications')
              .update(lumenPayload)
              .eq('id', existing.id);
            if (updErr) return NextResponse.json({ success: false, message: updErr.message }, { status: 500 });
          } else {
            const { error: insErr } = await supabase
              .from('delegate_applications')
              .insert([lumenPayload]);
            if (insErr) return NextResponse.json({ success: false, message: insErr.message }, { status: 500 });
          }

          await supabase.from('draft_leads').delete().ilike('email', email);

          // Mirror to Google Apps Script (archives Lumen transaction screenshot to Drive & logs to Sheet)
          const appsUrl = process.env.NEXT_PUBLIC_GOOGLE_APP_SCRIPT_URL;
          if (appsUrl) {
            fetch(appsUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({
                action: 'SUBMIT_LUMEN',
                regId: savedRegId,
                fullName,
                email,
                phone,
                emergencyName,
                emergencyPhone,
                school,
                grade,
                dob,
                address,
                experience,
                pref1_committee: pref1Committee,
                pref1_country: pref1Country,
                pref2_committee: pref2Committee,
                pref2_country: pref2Country,
                pref3_committee: pref3Committee,
                pref3_country: pref3Country,
                payment_utr: paymentUtr,
                payment_screenshot_link: paymentScreenshotUrl || paymentScreenshotBase64,
                paymentScreenshotBase64,
                screenshotName: body.screenshotName || `Lumen_Payment_${savedRegId}.png`,
              }),
            }).catch(() => { });
          }
        } catch (err) {
          return NextResponse.json({ success: false, message: err.message }, { status: 500 });
        }
      }

      // Send "Waiting for Verification" email to Lumen MUN Delegate + CC Resolve
      await sendTransactionalEmail({
        to: email,
        cc: RESOLVE_CC_EMAIL,
        name: fullName,
        subject: `Lumen Transfer Received — Payment Proof Under Verification [${savedRegId}]`,
        eyebrow: 'Lumen MUN Transfer · Waiting for Approval',
        title: 'Your Transfer & Payment Proof Are Under Review',
        text:
          `Welcome to Resolve MUN 2.0! We have received your Lumen MUN transfer details, transaction proof (UTR: ${paymentUtr || 'Attached'}), and committee preferences.\n\n` +
          `Registration ID: ${savedRegId}\nPreferences: ${[pref1Committee, pref2Committee, pref3Committee].filter(Boolean).join(' · ')}\n\n` +
          `Our Secretariat is currently verifying your Lumen transaction screenshot. Once approved, your official Digital Gate Pass & Committee Allotment will be unlocked.\n\n` +
          `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
          `Resolve MUN 2.0 Secretariat`,
        ctaLabel: 'Track Status on Dashboard',
        ctaUrl: 'https://resolvemun.in/dashboard',
        highlightBox: {
          label: 'Lumen Transfer Reference',
          value: `${savedRegId} · UTR: ${paymentUtr || 'Attached'} · Waiting for Approval`,
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        regId: savedRegId,
        message: 'Lumen Delegate transfer & payment proof submitted! Awaiting Secretariat approval.',
      });
    }

    if (action === 'COMPLETE_NORTHFIELD_ONBOARDING') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return NextResponse.json({ success: false, message: 'Valid signed-in email is required.' }, { status: 400 });
      }
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      const grade = String(body.grade || '').trim();
      const dob = String(body.dob || '').trim();
      const address = String(body.address || '').trim();
      const emergencyName = String(body.emergencyName || '').trim();
      const emergencyPhone = String(body.emergencyPhone || '').trim();
      const experience = String(body.experience || 'First Timer / N/A').trim();
      const pref1Committee = String(body.pref1Committee || '').trim();
      const pref1Country = String(body.pref1Country || '').trim();
      const pref2Committee = String(body.pref2Committee || '').trim();
      const pref2Country = String(body.pref2Country || '').trim();
      const pref3Committee = String(body.pref3Committee || '').trim();
      const pref3Country = String(body.pref3Country || '').trim();
      const paymentUtr = String(body.paymentUtr || '').trim();

      if (!fullName || !phone || !grade || !dob || !emergencyName || !emergencyPhone || !pref1Committee || !pref2Committee || !pref3Committee) {
        return NextResponse.json(
          { success: false, message: 'Please complete your details, parent contact, DOB, and all 3 committee preferences.' },
          { status: 400 }
        );
      }
      const cleanDelPhone = phone.replace(/\D/g, '').slice(-10);
      const cleanEmgPhone = emergencyPhone.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(cleanDelPhone) || !/^[6-9]\d{9}$/.test(cleanEmgPhone)) {
        return NextResponse.json(
          { success: false, message: 'Please enter valid 10-digit Indian mobile numbers for yourself and your parent/guardian.' },
          { status: 400 }
        );
      }
      if (cleanDelPhone === cleanEmgPhone) {
        return NextResponse.json(
          { success: false, message: "Parent / Emergency number cannot be the same as the delegate's phone number." },
          { status: 400 }
        );
      }
      if (new Set([pref1Committee, pref2Committee, pref3Committee].map((c) => c.toUpperCase())).size < 3) {
        return NextResponse.json(
          { success: false, message: 'Please select 3 distinct committees.' },
          { status: 400 }
        );
      }
      if (!paymentUtr) {
        return NextResponse.json(
          { success: false, message: 'Please enter your UPI transaction ID / UTR reference.' },
          { status: 400 }
        );
      }

      let savedRegId = `RM-NF-${Math.floor(1000 + Math.random() * 9000)}`;
      if (supabase) {
        try {
          const { data: existing } = await supabase
            .from('delegate_applications')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();

          if (existing?.id) {
            const exIdUp = String(existing.reg_id || '').toUpperCase();
            const exRefUp = String(existing.referral || '').toUpperCase();
            const exInfoUp = String(existing.additional_info || '').toUpperCase();
            const isExistingNf = exIdUp.startsWith('RM-NF-') || exRefUp === 'NORTHFIELD' || exInfoUp.includes('NORTHFIELD_HOST_SCHOOL');
            if (!isExistingNf) {
              return NextResponse.json(
                {
                  success: false,
                  message: `This email (${email}) is already registered under ${existing.reg_id || 'another pass'}. Please use a different email or open your Dashboard.`,
                },
                { status: 409 }
              );
            }
            savedRegId = exIdUp.startsWith('RM-NF-') ? existing.reg_id : savedRegId;
          } else {
            // Ensure collision-free RM-NF-XXXX ID
            for (let attempt = 0; attempt < 8; attempt++) {
              const { data: clash } = await supabase
                .from('delegate_applications')
                .select('id')
                .eq('reg_id', savedRegId)
                .limit(1);
              if (!clash || clash.length === 0) break;
              savedRegId = `RM-NF-${Math.floor(1000 + Math.random() * 9000)}`;
            }
          }

          let paymentScreenshotUrl = String(body.paymentScreenshotUrl || '').trim() || existing?.payment_screenshot_url || '';
          const paymentScreenshotBase64 = String(body.paymentScreenshotBase64 || '').trim();
          if (!paymentScreenshotUrl && paymentScreenshotBase64) {
            paymentScreenshotUrl = await uploadBase64ProofToStorage(paymentScreenshotBase64, 'payment-screenshots', savedRegId);
          }
          if (!paymentScreenshotUrl) {
            return NextResponse.json(
              { success: false, message: 'Please upload your ₹1,800 payment screenshot.' },
              { status: 400 }
            );
          }

          const isAlreadyAllocated = Boolean(String(existing?.allocated_committee || '').trim());
          const alreadyVerified = String(existing?.payment_status || '').toUpperCase() === 'VERIFIED';

          const nfPayload = {
            reg_id: savedRegId,
            name: fullName,
            email,
            phone,
            institute: 'Northfield International School',
            grade,
            dob,
            address,
            emergency_name: emergencyName,
            emergency_phone: emergencyPhone,
            experience,
            transport: 'No (Host School — Northfield)',
            pref1_committee: isAlreadyAllocated ? existing.pref1_committee : pref1Committee,
            pref1_country: isAlreadyAllocated ? existing.pref1_country : pref1Country,
            pref2_committee: isAlreadyAllocated ? existing.pref2_committee : pref2Committee,
            pref2_country: isAlreadyAllocated ? existing.pref2_country : pref2Country,
            pref3_committee: isAlreadyAllocated ? existing.pref3_committee : pref3Committee,
            pref3_country: isAlreadyAllocated ? existing.pref3_country : pref3Country,
            registration_fee: 1800,
            payment_utr: paymentUtr,
            payment_screenshot_url: paymentScreenshotUrl,
            referral: 'NORTHFIELD',
            payment_status: alreadyVerified ? 'VERIFIED' : 'PENDING_VERIFICATION',
            status: alreadyVerified ? (isAlreadyAllocated ? 'ALLOTTED' : 'Confirmed') : 'PENDING',
            additional_info: body.liabilityAccepted ? 'NORTHFIELD_HOST_SCHOOL | LIABILITY_ACCEPTED' : 'NORTHFIELD_HOST_SCHOOL',
            updated_at: new Date().toISOString(),
          };

          if (existing?.id) {
            const { error: updErr } = await supabase
              .from('delegate_applications')
              .update(nfPayload)
              .eq('id', existing.id);
            if (updErr) return NextResponse.json({ success: false, message: updErr.message }, { status: 500 });
          } else {
            const { error: insErr } = await supabase
              .from('delegate_applications')
              .insert([nfPayload]);
            if (insErr) return NextResponse.json({ success: false, message: insErr.message }, { status: 500 });
          }

          await supabase.from('draft_leads').delete().ilike('email', email);
        } catch (err) {
          return NextResponse.json({ success: false, message: err.message }, { status: 500 });
        }
      }

      await sendTransactionalEmail({
        to: email,
        cc: RESOLVE_CC_EMAIL,
        name: fullName,
        subject: `Northfield Registration Received — Verification Pending [${savedRegId}]`,
        eyebrow: 'Northfield International School · ₹1,800 Host Rate',
        title: 'Registration Received',
        text:
          `Thank you for registering for Resolve MUN 2.0 via the Northfield International School portal!\n\n` +
          `Registration ID: ${savedRegId}\nFee: ₹1,800 (Host School Rate · No Bus Transport)\nUTR: ${paymentUtr}\nPreferences: ${[pref1Committee, pref2Committee, pref3Committee].filter(Boolean).join(' · ')}\n\n` +
          `Our team is verifying your payment screenshot. Once approved, your QR Gate Pass and committee allotment will appear on your dashboard.\n\n` +
          `Resolve MUN 2.0 Secretariat`,
        ctaLabel: 'Open Dashboard',
        ctaUrl: 'https://resolvemun.in/dashboard',
        highlightBox: {
          label: 'Northfield Delegate Pass',
          value: `${savedRegId} · ₹1,800 · UTR: ${paymentUtr}`,
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        regId: savedRegId,
        message: 'Northfield registration submitted! Awaiting payment verification.',
      });
    }

    if (action === 'DELETE_SECRETARIAT_CODE') {
      const email = String(body.email || '').trim().toLowerCase();
      const code = normalizeCode(body.code);
      if (!email || !code) {
        return NextResponse.json({ success: false, message: 'Email and code required.' }, { status: 400 });
      }
      // Protect payouts: never allow deleting a code that delegates already registered with!
      const allDelegates = await fetchAllDelegateRows();
      const usedCount = allDelegates.filter(
        (d) => d.referralCode === code && d.email !== email
      ).length;
      if (usedCount > 0) {
        return NextResponse.json(
          {
            success: false,
            message: `Cannot delete "${code}" because ${usedCount} delegate(s) already registered using it. Keeping it active protects your cash payout!`,
          },
          { status: 400 }
        );
      }
      const { row, referralCodes: dbCodes } = await loadSiteSettingsRow();
      const allCodes = mergeCodesWithMemory(dbCodes);
      const updated = allCodes.filter(
        (c) => !(normalizeCode(c.code) === code && String(c.ownerEmail || '').trim().toLowerCase() === email)
      );
      memorySecretariatCodes.delete(code);
      await saveReferralCodesToSettings(row, updated);
      return NextResponse.json({ success: true, deleted: code });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
