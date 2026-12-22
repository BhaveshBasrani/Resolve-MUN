import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { isAdminRequestAuthorized } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

const SHEET_ID = '1XnQWEz3p5finzlaTR4DjPqKwMN3mTCins5EnhE7sKXI';

const COMMITTEE_TABS = [
  { key: 'DISEC', gid: '1167976843' },
  { key: 'UNHRC', gid: '0' },
  { key: 'UNCSW', gid: '2044649445' },
  { key: 'Lok Sabha', gid: '1180806157' },
  { key: 'Marvel', gid: '1805064392' },
  { key: 'IFI', gid: '273836606' },
];

// Lightweight 30-second server cache for instant responses + real-time freshness
let cachedPayload = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30 * 1000;

function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  row.push(cur.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function normalizeCommitteeKey(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s.includes('disec')) return 'DISEC';
  if (s.includes('unhrc')) return 'UNHRC';
  if (s.includes('uncsw')) return 'UNCSW';
  if (s.includes('lok sabha') || s.includes('loksabha')) return 'Lok Sabha';
  if (s.includes('marvel')) return 'Marvel';
  if (s.includes('ifi') || s.includes('film')) return 'IFI';
  return '';
}

const ALIAS_MAP = {
  usa: 'united states of america',
  us: 'united states of america',
  'united states': 'united states of america',
  uk: 'united kingdom',
  britain: 'united kingdom',
  'great britain': 'united kingdom',
  dprk: 'democratic peoples republic of korea',
  'north korea': 'democratic peoples republic of korea',
  'south korea': 'republic of korea',
  rok: 'republic of korea',
  drc: 'democratic republic of the congo',
  'democratic republic of congo': 'democratic republic of the congo',
  uae: 'united arab emirates',
  russia: 'russian federation',
  'russian federation': 'russian federation',
  china: 'peoples republic of china',
  prc: 'peoples republic of china',
  srk: 'shah rukh khan',
  'kiren rijuju': 'kiren rijiju',
  afghanisthan: 'afghanistan',
  turkey: 'turkiye',
  'dr shashi tharoor': 'shashi tharoor',
  'ss rajamouli': 's s rajamouli',
  'jr ntr': 'jr ntr',
  'ntr jr': 'jr ntr',
  'dil raju': 'dil raju',
  czechia: 'czech republic',
  'czech republic': 'czech republic',
  'spider man': 'tom hollands spiderman',
  'spiderman': 'tom hollands spiderman',
  'tom holland spiderman': 'tom hollands spiderman',
  'tom holland spider man': 'tom hollands spiderman',
  'tom hollands spider man': 'tom hollands spiderman',
  'peter parker': 'tom hollands spiderman',
  'iron man': 'tony stark',
  'captain america': 'steve rogers',
  'black widow': 'natasha romanoff',
  'scarlet witch': 'wanda maximoff',
};

function canonicalizePortfolio(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ') // drop parenthetical abbreviations like (USA), (DPRK)
    .replace(/[–—-]\s*[a-z0-9()\/\s]+$/i, (m, offset, str) => {
      // Strip Lok Sabha party suffix like "– BJP", "– INC", "– NCP-SP"
      return offset > 2 ? '' : m;
    })
    .replace(/['’`.]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  if (ALIAS_MAP[cleaned]) return ALIAS_MAP[cleaned];
  // Also strip leading "dr " honorific
  const noDr = cleaned.replace(/^dr\s+/, '');
  if (ALIAS_MAP[noDr]) return ALIAS_MAP[noDr];
  return noDr;
}

function buildPortfolioKeys(raw) {
  const keys = new Set();
  const full = String(raw || '').trim();
  if (!full) return keys;

  const base = canonicalizePortfolio(full);
  if (base) keys.add(base);

  // Also capture anything inside parentheses (e.g. "USA", "SRK", "DPRK")
  const parenMatches = full.match(/\(([^)]+)\)/g) || [];
  for (const pm of parenMatches) {
    const inner = pm.slice(1, -1).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    if (inner) {
      keys.add(ALIAS_MAP[inner] || inner);
    }
  }

  // Raw alphanumeric lowercase without stripping dashes (for exact matches)
  const rawSimple = full.toLowerCase().replace(/['’`.]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (rawSimple) keys.add(ALIAS_MAP[rawSimple] || rawSimple);

  return keys;
}

async function fetchSheetRedCutoff(tab) {
  try {
    const htmlUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview/sheet?headers=false&gid=${tab.gid}`;
    const res = await fetch(htmlUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const html = await res.text();
    const redClasses = new Set();
    for (const m of html.matchAll(/\.(s\d+)\{([^}]+)\}/g)) {
      const bg = (m[2].match(/background-color:\s*([^;]+)/i)?.[1] || '').trim().toLowerCase();
      if (/^#(ff0000|f00|e06666|ea9999|f4cccc|cc0000|dd7e6b|e00|ff3333|ff1111)/i.test(bg)) {
        redClasses.add(m[1]);
      }
    }
    if (redClasses.size === 0) return null;
    // Find the first cell text that carries a red background class
    for (const m of html.matchAll(/<td class="(s\d+)"[^>]*>([^<]*)<\/td>/g)) {
      if (redClasses.has(m[1])) {
        const txt = m[2].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
        if (txt) return canonicalizePortfolio(txt);
      }
    }
  } catch (_) {}
  return null;
}

async function fetchSheetTab(tab) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${tab.gid}`;
  const [res, redCutoffKey] = await Promise.all([
    fetch(url, { cache: 'no-store' }),
    fetchSheetRedCutoff(tab),
  ]);
  if (!res.ok) return [];
  const csv = await res.text();
  const rows = parseCsvRows(csv);
  const items = [];
  const seen = new Set();

  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i];
    const rawCell = (cols[0] || '').trim();
    if (!rawCell) continue;

    // Handle multi-line pasted cells cleanly
    const subLines = rawCell
      .split(/\r?\n/)
      .map((s) => s.replace(/[,\\]+$/g, '').replace(/^["']+|["']+$/g, '').trim())
      .filter(Boolean);

    const colB = (cols[1] || '').trim().toLowerCase();
    const explicitSheetTaken =
      subLines.length === 1 &&
      ['taken', 'allocated', 'allotted', 'assigned', 'yes', 'booked'].includes(colB);

    for (const name of subLines) {
      const lower = name.toLowerCase();
      if (
        i === 0 &&
        (lower === 'allocations' ||
          lower === 'allocation' ||
          lower === 'portfolio' ||
          lower === 'portfolios' ||
          lower === 'country' ||
          lower === 'countries' ||
          lower === 'character' ||
          lower === 'name')
      ) {
        continue;
      }
      if (seen.has(lower)) continue;
      seen.add(lower);
      items.push({
        name,
        sheetTaken: explicitSheetTaken,
      });
    }
  }

  // Apply "red and below are unallocated" rule from the sheet:
  // If a red divider row exists on this tab, every row strictly ABOVE it is taken.
  if (redCutoffKey) {
    const cutoffIdx = items.findIndex((it) => canonicalizePortfolio(it.name) === redCutoffKey);
    if (cutoffIdx > 0) {
      for (let idx = 0; idx < cutoffIdx; idx++) {
        items[idx].sheetTaken = true;
      }
    }
  }

  return items;
}

function formatMatrixResponse(payload, isAdmin) {
  if (isAdmin) {
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }
  const publicCommittees = { ...(payload.committees || {}) };
  if (publicCommittees.Marvel) {
    publicCommittees.Marvel = {
      key: 'Marvel',
      classified: true,
      total: 0,
      taken: 0,
      available: 0,
      portfolios: [],
    };
  }
  return NextResponse.json(
    { ...payload, committees: publicCommittees },
    { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
  );
}

export async function GET(request) {
  try {
    const isAdmin = isAdminRequestAuthorized(request);
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('fresh') === '1' || searchParams.get('refresh') === '1';

    if (!force && cachedPayload && Date.now() - cachedAt < CACHE_TTL_MS) {
      return formatMatrixResponse(cachedPayload, isAdmin);
    }

    // 1. Fetch all 6 committee tabs from Google Sheets + live Supabase allocations in parallel
    const [sheetResults, dbRes] = await Promise.all([
      Promise.allSettled(COMMITTEE_TABS.map((t) => fetchSheetTab(t))),
      supabase
        ? supabase
            .from('delegates')
            .select('allocated_committee, allocated_country, payment_status')
            .not('allocated_committee', 'is', null)
            .not('allocated_country', 'is', null)
        : Promise.resolve({ data: [] }),
    ]);

    // 2. Build live taken lookup map per committee from Supabase allocations
    const takenKeysByComm = {};
    const rawAllocationsByComm = {};
    for (const tab of COMMITTEE_TABS) {
      takenKeysByComm[tab.key] = new Set();
      rawAllocationsByComm[tab.key] = [];
    }

    const dbRows = Array.isArray(dbRes?.data) ? dbRes.data : [];
    for (const row of dbRows) {
      const ps = String(row.payment_status || '').toLowerCase();
      if (ps === 'rejected' || ps === 'cancelled') continue;
      const comm = normalizeCommitteeKey(row.allocated_committee);
      const country = String(row.allocated_country || '').trim();
      if (!comm || !country || !takenKeysByComm[comm]) continue;

      rawAllocationsByComm[comm].push(country);
      for (const k of buildPortfolioKeys(country)) {
        takenKeysByComm[comm].add(k);
      }
      // Also split multi-portfolio strings like "China , Russia" or "USA / UK"
      if (/[\/,]/.test(country)) {
        for (const part of country.split(/[\/,]+/)) {
          const p = part.trim();
          if (!p) continue;
          for (const k of buildPortfolioKeys(p)) {
            takenKeysByComm[comm].add(k);
          }
        }
      }
    }

    // 3. Merge Google Sheet portfolios with live taken status (keep exact sheet roster — never append typo rows)
    const committees = {};
    COMMITTEE_TABS.forEach((tab, idx) => {
      const r = sheetResults[idx];
      const sheetItems = r.status === 'fulfilled' ? r.value : [];
      const takenSet = takenKeysByComm[tab.key];

      const portfolios = sheetItems.map((item) => {
        const itemKeys = buildPortfolioKeys(item.name);
        let isTaken = item.sheetTaken;
        if (!isTaken) {
          for (const k of itemKeys) {
            if (takenSet.has(k)) {
              isTaken = true;
              break;
            }
          }
        }
        return {
          name: item.name,
          taken: isTaken,
        };
      });

      const takenCount = portfolios.filter((p) => p.taken).length;
      committees[tab.key] = {
        key: tab.key,
        gid: tab.gid,
        total: portfolios.length,
        taken: takenCount,
        available: Math.max(0, portfolios.length - takenCount),
        portfolios,
      };
    });

    const payload = {
      status: 'success',
      updatedAt: new Date().toISOString(),
      committees,
    };

    cachedPayload = payload;
    cachedAt = Date.now();

    return formatMatrixResponse(payload, isAdmin);
  } catch (err) {
    console.error('[GET /api/matrix] Error:', err);
    return NextResponse.json(
      { status: 'error', message: err?.message || 'Failed to load allocation matrix', committees: {} },
      { status: 500 }
    );
  }
}
