import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://rlmjuuaayyffyilesfka.supabase.co";

const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJsbWp1dWFheXlmZnlpbGVzZmthIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyOTA4NzEsImV4cCI6MjEwNDg2Njg3MX0.NOofOBGnxekyJgucemZVx3WnZGcpZAjecjelOjpMlLE";

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
    : null;

export const DEFAULT_COMMITTEE_CAPACITIES = {
  "UNCSW": 60,
  "UNHRC": 70,
  "DISEC": 80,
  "Lok Sabha": 85,
  "LOK SABHA": 85,
  "Marvel": 50,
  "IFI": 60,
};

export const DEFAULT_REFERRAL_CODES = [
  { code: "BHAFN01", ambassador: "Bhavik (Secretariat)", finalFee: 2350, active: true },
  { code: "TANHP27", ambassador: "Tanvi", finalFee: 2350, active: true },
  { code: "NIPLG23", ambassador: "Nipun", finalFee: 2350, active: true },
  { code: "SHRPL26", ambassador: "Shresth", finalFee: 2350, active: true },
  { code: "CHAUO31", ambassador: "Chaithanya", finalFee: 2350, active: true },
  { code: "MEGDA24", ambassador: "Meghana", finalFee: 2350, active: true },
  { code: "RESOLVE500", ambassador: "Resolve Priority Delegate", finalFee: 2000, active: true },
  { code: "EARLYBIRD", ambassador: "Early Bird Offer", finalFee: 1999, active: true },
  { code: "ICFAI", ambassador: "ICFAI Institutional Partner", finalFee: 2000, active: true },
];

export const DEFAULT_FLASH_SALE = {
  active: true,
  fee: 2100,
  disableDelegateReferrals: true,
  label: "SPECIAL OFFER",
  startsAt: "2026-12-19T15:00:00.000Z", // 19 Dec 2026, 8:30 PM IST
  endsAt: "2026-12-27T18:29:59.000Z",   // End of conference (27 Dec 2026, 11:59 PM IST)
};

export function resolveFlashSale(raw = {}) {
  const fs =
    raw?.flash_sale ??
    raw?.flashSale ??
    raw?.committee_documents?.__flashSale ??
    raw?.committeeDocuments?.__flashSale ??
    DEFAULT_FLASH_SALE;
  if (!fs || fs.active === false) {
    return { active: false, fee: null, disableDelegateReferrals: false, label: "", startsAt: null, endsAt: null };
  }
  const endsMs = fs.endsAt ? Date.parse(fs.endsAt) : 0;
  const startsMs = fs.startsAt ? Date.parse(fs.startsAt) : 0;
  const now = Date.now();
  const isLive = Boolean(endsMs && now < endsMs && (!startsMs || now >= startsMs - 60000));
  return {
    active: isLive,
    fee: isLive && Number(fs.fee) > 0 ? Number(fs.fee) : null,
    disableDelegateReferrals: isLive && fs.disableDelegateReferrals !== false,
    label: String(fs.label || "24-HR FLASH SALE"),
    startsAt: fs.startsAt || null,
    endsAt: fs.endsAt || null,
  };
}

export const DEFAULT_SITE_SETTINGS = {
  registrationsOpen: true,
  delegateOpen: true,
  delegationOpen: true,
  ocOpen: true,
  ebOpen: false,
  socialsOpen: true,
  secretariatOpen: false,
  roundName: resolveFlashSale().active ? "SPECIAL OFFER" : "Round 3",
  delegateFee: resolveFlashSale().active ? 2100 : 2999,
  regularDelegateFee: 2999,
  flashSaleActive: resolveFlashSale().active,
  flashSaleEndsAt: resolveFlashSale().endsAt,
  delegateReferralsDisabled: resolveFlashSale().disableDelegateReferrals,
  delegationFee: 2200,
  ocFeeFull: 1500,
  ocFeeNoTransport: 1000,
  ocFeeBasic: 750,
  socialsFee: 499,
  maxDiscount: 300,
  upiId: "9618768589@nyes",
  upiPayee: "Nukala Sai Teja",
  committeeCapacities: DEFAULT_COMMITTEE_CAPACITIES,
  committeeDocuments: {},
  referralCodes: DEFAULT_REFERRAL_CODES,
  conferenceDates: "26, 27 December 2026",
  conferenceVenue: "Northfield International School",
  venueShort: "Northfield International School",
  venueAddress: "BMR Towers, H.No. 8-95/2, Devarayamjal Road, Kompally, Hyderabad, Telangana 500078",
  venueMapUrl: "https://www.google.com/maps/search/?api=1&query=Northfield+International+School+Devarayamjal+Road+Kompally+Hyderabad+500078",
  totalPrizePool: "TBA",
  delegationPrizePool: "₹15,000",
  prizePool: "TBA",
  liabilityFormUrl: "/liability",
};

/**
 * Normalize raw settings object (from Supabase snake_case or Firestore camelCase)
 */
export function normalizeSettings(raw = {}) {
  const isStalePlaceholder = (val) => {
    const s = String(val || "").trim().toLowerCase();
    return !s || s === "tba" || s.includes("to be announced") || s.includes("meridian");
  };
  const isStaleDates = (val) => {
    const s = String(val || "").trim().toLowerCase();
    return !s || s.includes("25, 26, 27") || s.includes("november");
  };

  const resolvedVenue = !isStalePlaceholder(raw.conference_venue)
    ? raw.conference_venue
    : !isStalePlaceholder(raw.conferenceVenue)
      ? raw.conferenceVenue
      : DEFAULT_SITE_SETTINGS.conferenceVenue;

  const resolvedVenueShort = !isStalePlaceholder(raw.venue_short)
    ? raw.venue_short
    : !isStalePlaceholder(raw.venueShort)
      ? raw.venueShort
      : resolvedVenue.split(",")[0].trim();

  const resolvedAddress = !isStalePlaceholder(raw.venue_address)
    ? raw.venue_address
    : !isStalePlaceholder(raw.venueAddress)
      ? raw.venueAddress
      : DEFAULT_SITE_SETTINGS.venueAddress;

  const resolvedMapUrl =
    raw.venue_map_url && !isStalePlaceholder(raw.venue_map_url)
      ? raw.venue_map_url
      : raw.venueMapUrl && !isStalePlaceholder(raw.venueMapUrl)
        ? raw.venueMapUrl
        : DEFAULT_SITE_SETTINGS.venueMapUrl;

  const resolvedDates = !isStaleDates(raw.conference_dates)
    ? raw.conference_dates
    : !isStaleDates(raw.conferenceDates)
      ? raw.conferenceDates
      : DEFAULT_SITE_SETTINGS.conferenceDates;

  const flashSale = resolveFlashSale(raw);
  const regularDelegateFee = Number(
    raw.delegate_fee ?? raw.delegate_base_fee ?? raw.delegateFee ?? 2670
  );
  const effectiveDelegateFee =
    flashSale.active && flashSale.fee ? flashSale.fee : regularDelegateFee;
  const baseRoundName = raw.round_name || raw.roundName || "Round 1";

  return {
    registrationsOpen:
      raw.registrations_open ?? raw.registrationsOpen ?? DEFAULT_SITE_SETTINGS.registrationsOpen,
    delegateOpen:
      raw.delegate_open ?? raw.delegateOpen ?? DEFAULT_SITE_SETTINGS.delegateOpen,
    delegationOpen:
      raw.delegation_open ?? raw.delegationOpen ?? DEFAULT_SITE_SETTINGS.delegationOpen,
    ocOpen: raw.oc_open ?? raw.ocOpen ?? DEFAULT_SITE_SETTINGS.ocOpen,
    ebOpen: raw.eb_open ?? raw.ebOpen ?? DEFAULT_SITE_SETTINGS.ebOpen,
    socialsOpen:
      raw.socials_open ?? raw.socialsOpen ?? DEFAULT_SITE_SETTINGS.socialsOpen,
    secretariatOpen:
      raw.secretariat_open ?? raw.secretariatOpen ?? DEFAULT_SITE_SETTINGS.secretariatOpen,
    roundName: flashSale.active ? flashSale.label : baseRoundName,
    regularRoundName: baseRoundName,
    delegateFee: effectiveDelegateFee,
    regularDelegateFee,
    flashSaleActive: flashSale.active,
    flashSaleEndsAt: flashSale.endsAt,
    delegateReferralsDisabled: flashSale.disableDelegateReferrals,
    delegationFee: Number(
      raw.delegation_fee ?? raw.delegationFee ?? DEFAULT_SITE_SETTINGS.delegationFee
    ),
    ocFeeFull: Number(
      raw.oc_fee_full ?? raw.ocFeeFull ?? DEFAULT_SITE_SETTINGS.ocFeeFull
    ),
    ocFeeNoTransport: Number(
      raw.oc_fee_no_transport ??
      raw.ocFeeNoTransport ??
      DEFAULT_SITE_SETTINGS.ocFeeNoTransport
    ),
    ocFeeBasic: Number(
      raw.oc_fee_basic ?? raw.ocFeeBasic ?? DEFAULT_SITE_SETTINGS.ocFeeBasic
    ),
    socialsFee: Number(
      raw.socials_fee ?? raw.socialsFee ?? DEFAULT_SITE_SETTINGS.socialsFee
    ),
    maxDiscount: Number(
      raw.max_discount ?? raw.maxDiscount ?? DEFAULT_SITE_SETTINGS.maxDiscount
    ),
    upiId: raw.upi_id || raw.upiId || DEFAULT_SITE_SETTINGS.upiId,
    upiPayee: raw.upi_payee || raw.upiPayee || DEFAULT_SITE_SETTINGS.upiPayee,
    committeeCapacities: raw.committee_capacities ?? raw.committeeCapacities ?? DEFAULT_COMMITTEE_CAPACITIES,
    committeeDocuments: raw.committee_documents ?? raw.committeeDocuments ?? {},
    referralCodes: Array.isArray(raw.referral_codes)
      ? raw.referral_codes
      : Array.isArray(raw.referralCodes)
        ? raw.referralCodes
        : DEFAULT_REFERRAL_CODES,
    conferenceDates: resolvedDates,
    conferenceVenue: resolvedVenue,
    venueShort: resolvedVenueShort,
    venueAddress: resolvedAddress,
    venueMapUrl: resolvedMapUrl,
    totalPrizePool:
      raw.total_prize_pool || raw.totalPrizePool || DEFAULT_SITE_SETTINGS.totalPrizePool,
    delegationPrizePool:
      raw.delegation_prize_pool || raw.delegationPrizePool || DEFAULT_SITE_SETTINGS.delegationPrizePool,
    prizePool:
      raw.prize_pool || raw.prizePool || DEFAULT_SITE_SETTINGS.prizePool,
    liabilityFormUrl:
      raw.liability_form_url ||
      raw.liabilityFormUrl ||
      raw.committee_documents?.__liabilityFormUrl ||
      raw.committeeDocuments?.__liabilityFormUrl ||
      DEFAULT_SITE_SETTINGS.liabilityFormUrl,
  };
}

/**
 * Upload a file or base64 data URI to Supabase Storage (with automatic data-URI fallback)
 */
export async function uploadFileToSupabase(fileOrDataUrl, folder = "receipts", prefix = "RM26") {
  if (!fileOrDataUrl) return "";
  if (!supabase) return typeof fileOrDataUrl === "string" ? fileOrDataUrl : "";

  try {
    let blob = null;
    let ext = "png";

    if (typeof fileOrDataUrl === "string" && fileOrDataUrl.startsWith("data:")) {
      try {
        const res = await fetch(fileOrDataUrl);
        blob = await res.blob();
        const mime = blob.type || "";
        ext = mime.split("/")[1]?.split("+")[0] || (fileOrDataUrl.includes("application/pdf") ? "pdf" : "png");
      } catch (_) {
        const parts = fileOrDataUrl.split(",");
        const mimeMatch = parts[0]?.match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : "image/png";
        ext = mime.split("/")[1] || "png";
        const byteString = atob(parts[1] || "");
        const ia = new Uint8Array(byteString.length);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        blob = new Blob([ia], { type: mime });
      }
    } else if (typeof File !== "undefined" && fileOrDataUrl instanceof File) {
      blob = fileOrDataUrl;
      ext = (fileOrDataUrl.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "png";
    }

    if (!blob) return typeof fileOrDataUrl === "string" ? fileOrDataUrl : "";

    const path = `${folder}/${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const contentType = blob.type || (ext.toLowerCase() === "pdf" ? "application/pdf" : ext.toLowerCase() === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "image/png");
    const { data, error } = await supabase.storage
      .from("resolve-uploads")
      .upload(path, blob, { upsert: true, contentType });

    if (!error && data) {
      const { data: pub } = supabase.storage.from("resolve-uploads").getPublicUrl(path);
      if (pub?.publicUrl) return pub.publicUrl;
    }
  } catch (err) {
    console.warn("[Supabase Storage] Upload notice:", err?.message || err);
  }

  return typeof fileOrDataUrl === "string" ? fileOrDataUrl : "";
}

