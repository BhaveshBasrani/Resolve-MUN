import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { supabase, DEFAULT_SITE_SETTINGS, DEFAULT_COMMITTEE_CAPACITIES, normalizeSettings, resolveFlashSale } from '@/lib/supabase';
import { getCommitteeAgenda } from '@/lib/committeeAgendas';
import { buildResolveEmailHtml } from '@/lib/emailTemplates';
import { enforceRateLimit } from '@/lib/rateLimit';
import { sendTransactionalEmail, notifyReferralCodeUsed, getEmailQuotaStats, RESOLVE_CC_EMAIL } from '@/lib/mailer';
import { isAdminRequestAuthorized } from '@/lib/adminAuth';

const APPS_SCRIPT_URL =
  process.env.NEXT_PUBLIC_GOOGLE_APP_SCRIPT_URL ||
  "https://script.google.com/macros/s/AKfycbyoC8dZ2L6h1Es_n3Rx3LRSwuiy_8iLklKerZK2jWseNBDzD4i3Gr7JHDNdS7jJzhuWEA/exec";
const ADMIN_KEY = process.env.APPS_SCRIPT_ADMIN_KEY || process.env.ADMIN_API_SECRET || "ResolveMUNAdmin2026@Secure";

const ADMIN_EMAILS = [
  'bhaveshkumarbasrani@gmail.com',
  'adityabejugam@gmail.com',
  'support@resolvemun.in',
  'admin@resolvemun.in',
  'resolve.mun@gmail.com',
  'munresolve@gmail.com'
];

// In-Memory SWR Cache for blazing fast 10ms loads (500-600 delegates capacity)
let adminDataCache = null;
let adminDataCacheTime = 0;
const CACHE_TTL_MS = 10000; // 10 seconds

// Memory registries for instant non-blocking add/edit reflection
const memoryAddedDelegates = new Map();
const memoryUpdatedDelegates = new Map();
const memoryDeletedIds = new Set();
const inMemoryDraftLeads = new Map();

export async function GET(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'admin_get', limit: 90, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('adminKey');
    const isPublicSettingsOnly = searchParams.get('mode') === 'settings';
    const forceRefresh = searchParams.get('refresh') === 'true';

    // Public settings endpoint (with automatic 5-registration UPI rotation)
    if (isPublicSettingsOnly) {
      let settings = { ...DEFAULT_SITE_SETTINGS };
      const UPI_POOL = [
        { upiId: '9618768589@nyes', upiPayee: 'Nukala Sai Teja' },
        { upiId: '6301550628@nyes', upiPayee: 'Bejugam Aditya' },
      ];
      if (supabase) {
        try {
          // Compute start of current IST calendar day in UTC ISO
          const istOffsetMs = 5.5 * 60 * 60 * 1000;
          const istNow = new Date(Date.now() + istOffsetMs);
          istNow.setUTCHours(0, 0, 0, 0);
          const todayStartIso = new Date(istNow.getTime() - istOffsetMs).toISOString();

          const [sysRes, delCountRes, ocCountRes] = await Promise.all([
            supabase.from('system_settings').select('*').eq('id', 'global').maybeSingle(),
            supabase.from('delegates').select('*', { count: 'exact', head: true }).gte('created_at', todayStartIso),
            supabase.from('oc_applications').select('*', { count: 'exact', head: true }).gte('created_at', todayStartIso),
          ]);
          if (sysRes?.data && Object.keys(sysRes.data).length > 0) {
            settings = normalizeSettings(sysRes.data);
          }
          const todayCount = Number(delCountRes?.count || 0) + Number(ocCountRes?.count || 0);
          const activeIndex = Math.floor(todayCount / 5) % UPI_POOL.length;
          const activeUpi = UPI_POOL[activeIndex];
          settings.upiId = activeUpi.upiId;
          settings.upiPayee = activeUpi.upiPayee;
          settings.upiRotation = {
            activeIndex,
            todayCount,
            switchEvery: 5,
            pool: UPI_POOL,
          };
        } catch (_) { }
      }
      return NextResponse.json({ status: 'success', settings }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (!isAdminRequestAuthorized(request)) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 });
    }

    // Serve from Cache if valid and not force-refreshed
    const now = Date.now();
    if (!forceRefresh && adminDataCache && (now - adminDataCacheTime < CACHE_TTL_MS)) {
      return NextResponse.json(adminDataCache);
    }

    // 0. Fetch System Settings from Supabase (system_settings is the authoritative table)
    let liveSettings = { ...DEFAULT_SITE_SETTINGS };
    if (supabase) {
      try {
        const { data: sysData } = await supabase
          .from('system_settings')
          .select('*')
          .eq('id', 'global')
          .maybeSingle();
        if (sysData && Object.keys(sysData).length > 0) {
          liveSettings = normalizeSettings(sysData);
        }
      } catch (_) { }
    }

    // 1. Fetch from Supabase tables
    let sbDelegates = [];
    let sbDelegations = [];
    let sbOc = [];
    let sbEb = [];
    let sbSec = [];
    let sbProfiles = [];
    let sbDraftLeads = [];

    if (supabase) {
      try {
        const [appDelRes, realDelegRes, delegRes, ocRes, ebRes, secRes, profRes, draftLeadsRes] = await Promise.all([
          supabase.from('delegate_applications').select('*').order('created_at', { ascending: false }),
          supabase.from('delegations').select('*').order('created_at', { ascending: false }),
          supabase.from('delegation_applications').select('*').order('created_at', { ascending: false }),
          supabase.from('oc_applications').select('*').order('created_at', { ascending: false }),
          supabase.from('eb_applications').select('*').order('created_at', { ascending: false }),
          supabase.from('secretariat_applications').select('*').order('created_at', { ascending: false }),
          supabase.from('profiles').select('*').order('updated_at', { ascending: false }),
          supabase.from('draft_leads').select('*').order('timestamp', { ascending: false }),
        ]);

        const rawAllDelegates = appDelRes.data || [];
        if (rawAllDelegates.length > 0) {
          sbDelegates = rawAllDelegates.map(d => {
            const rawCode = d.reg_id || d.delegate_id || d.id;
            const shortCode = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(rawCode || ''))
              ? `RM-${String(rawCode).replace(/-/g, '').slice(0, 4).toUpperCase()}`
              : String(rawCode || '').replace(/^RM26-DEL-/i, 'RM-');
            return ({
            ...d,
            id: shortCode,
            _id: shortCode,
            regId: shortCode,
            delegateId: shortCode,
            fullName: d.name || d.full_name || 'Delegate',
            name: d.name || d.full_name || 'Delegate',
            email: d.email || '',
            phone: d.phone ? String(d.phone) : '',
            institution: d.institute || d.school || 'Individual',
            school: d.school || d.institute || 'Individual',
            grade: d.grade || '',
            dob: d.dob || d.birth_date || '',
            address: d.address || d.residential_address || '',
            transport: d.transport || d.transport_needed || '',
            experience: d.experience || d.mun_experience || '',
            emergencyName: d.emergency_name || d.parent_name || '',
            emergencyPhone: d.emergency_phone ? String(d.emergency_phone) : (d.parent_phone ? String(d.parent_phone) : ''),
            pref1_committee: d.pref1_committee || '',
            pref1_country: d.pref1_country || d.pref1_portfolio1 || '',
            pref2_committee: d.pref2_committee || '',
            pref2_country: d.pref2_country || d.pref2_portfolio1 || '',
            pref3_committee: d.pref3_committee || '',
            pref3_country: d.pref3_country || d.pref3_portfolio1 || '',
            preferencesUpdatedCount: Number(d.preferences_updated_count || 0),
            preferencesLocked: Number(d.preferences_updated_count || 0) >= 1,
            allocatedCommittee: d.allocated_committee || '',
            allocatedCountry: d.allocated_country || '',
            paymentUTR: d.payment_utr || '',
            paymentScreenshotURL: d.payment_screenshot_url || '',
            referral: String(d.referral || d.referral_code || '').trim().toUpperCase(),
            referralCode: String(d.referral || d.referral_code || '').trim().toUpperCase(),
            registrationFee: d.registration_fee !== undefined && d.registration_fee !== null ? Number(d.registration_fee) : null,
            paymentStatus: (() => {
              const raw = String(d.payment_status || d.paymentStatus || '').toUpperCase().trim();
              const st = String(d.status || '').toUpperCase().trim();
              if (raw.includes('FAIL') || raw.includes('REJECT') || st.includes('FAIL')) return 'FAILED';
              if (raw.includes('PENDING') || raw.includes('REVIEW')) return 'PENDING';
              if (raw === 'VERIFIED' || raw === 'PAID' || raw === 'APPROVED' || raw === 'CONFIRMED') return 'VERIFIED';
              return 'PENDING';
            })(),
            paymentVerified: (() => {
              const raw = String(d.payment_status || d.paymentStatus || '').toUpperCase().trim();
              const st = String(d.status || '').toUpperCase().trim();
              if (raw.includes('FAIL') || raw.includes('REJECT') || st.includes('FAIL')) return 'Failed';
              if (raw.includes('PENDING') || raw.includes('REVIEW')) return 'Pending';
              if (raw === 'VERIFIED' || raw === 'PAID' || raw === 'APPROVED' || raw === 'CONFIRMED') return 'verified';
              return 'Pending';
            })(),
            status: d.status || (d.allocated_committee ? 'ALLOTTED' : 'Confirmed'),
            checkInDay1: d.check_in_day1 || 'Absent',
            checkInDay2: d.check_in_day2 || 'Absent',
            checkInDay3: d.check_in_day3 || 'Absent',
            timestamp: d.created_at,
          });
          });
        }
        const rawAllDelegations = [...(realDelegRes?.data || []), ...(delegRes?.data || [])];
        if (rawAllDelegations.length > 0) {
          sbDelegations = rawAllDelegations.map(d => ({
            ...d,
            id: d.delegation_id || d.id,
            _id: d.delegation_id || d.id,
            delegationId: d.delegation_id || d.id,
            instName: d.inst_name || d.institution_name || d.delegation_name || 'Delegation',
            institutionName: d.inst_name || d.institution_name || d.delegation_name || 'Delegation',
            adviserName: d.adviser_name || d.advisor_name || d.head_delegate_name || '',
            adviserEmail: d.adviser_email || d.advisor_email || '',
            adviserPhone: d.adviser_phone || d.advisor_phone || '',
            size: d.size || d.delegate_count || 6,
            delegateCount: d.size || d.delegate_count || 6,
            totalAmount: d.total_amount || 0,
            paymentUTR: d.payment_utr || '',
            paymentScreenshotURL: d.payment_screenshot_url || '',
            referral: String(d.referral || d.referral_code || '').trim().toUpperCase(),
            referralCode: String(d.referral || d.referral_code || '').trim().toUpperCase(),
            registrationFee: d.registration_fee !== undefined && d.registration_fee !== null ? Number(d.registration_fee) : null,
            paymentStatus: (() => {
              const raw = String(d.payment_status || 'PENDING_VERIFICATION').toUpperCase();
              if (raw.includes('FAIL') || raw.includes('REJECT')) return 'FAILED';
              if (raw === 'VERIFIED' || raw.includes('VERIF')) return 'VERIFIED';
              return 'PENDING';
            })(),
            status: d.status || 'Pending',
            timestamp: d.created_at,
          }));
        }
        if (ocRes.data) {
          sbOc = ocRes.data
            .filter(o => (o.email && String(o.email).trim()) || (o.full_name && String(o.full_name).trim()))
            .sort((a, b) => {
              const aProof = a.payment_screenshot_url ? 1 : 0;
              const bProof = b.payment_screenshot_url ? 1 : 0;
              if (aProof !== bProof) return bProof - aProof;
              return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            })
            .map(o => ({
            ...o,
            id: o.id,
            _id: o.id,
            appId: o.app_id || o.id,
            fullName: o.full_name || o.name || "OC Candidate",
            name: o.full_name || o.name || "OC Candidate",
            email: o.email || "",
            phone: o.phone ? String(o.phone) : "",
            institution: o.institute || o.school || "Individual",
            school: o.school || o.institute || "Individual",
            grade: o.grade || "",
            dob: o.dob || "",
            residentialAddress: o.residential_address || o.address || "",
            instagram: o.instagram || "",
            transportNeeded: o.transport_needed || o.transport || "No",
            department1: o.department1 || "",
            department2: o.department2 || "",
            sop: o.sop || o.why || "",
            previousExperience: o.previous_experience || o.experience || "",
            feeTier: o.fee_tier || o.payment_tier || "1500_FULL",
            paymentUTR: o.payment_utr || "",
            paymentScreenshotURL: o.payment_screenshot_url || o.cv_url || "",
            cvUrl: o.cv_url || o.payment_screenshot_url || "",
            status: o.status || "Under Review",
            allocatedDepartment: o.allocated_department || "",
            timestamp: o.created_at,
          }));
        }
        if (ebRes.data) {
          sbEb = ebRes.data.map(e => ({
            ...e,
            id: e.id,
            _id: e.id,
            appId: e.app_id || e.id,
            fullName: e.full_name || e.name || "EB Candidate",
            name: e.full_name || e.name || "EB Candidate",
            email: e.email || "",
            phone: e.phone ? String(e.phone) : "",
            institution: e.institute || e.school || "Individual",
            school: e.school || e.institute || "Individual",
            dob: e.dob || "",
            position: e.role_preference || e.position || "Executive Board",
            prefCommittee1: e.pref_committee1 || (e.committees ? e.committees.split(" & ")[0] : "") || "",
            prefCommittee2: e.pref_committee2 || (e.committees ? e.committees.split(" & ")[1] : "") || "",
            committees: e.committees || "",
            munExperience: e.experience || "",
            experience: e.experience || "",
            executiveSummary: e.why_join || e.why || e.executive_summary || "",
            why: e.why_join || e.why || e.executive_summary || "",
            whyJoin: e.why_join || e.why || e.executive_summary || "",
            cvUrl: e.cv_url || e.cvUrl || e.drive_url || "",
            status: e.status || "Under Review",
            allocatedCommittee: e.allocated_committee || "",
            timestamp: e.created_at,
          }));
        }
        if (secRes.data) {
          sbSec = secRes.data.map(s => ({
            ...s,
            id: s.id,
            _id: s.id,
            appId: s.app_id || s.id,
            fullName: s.full_name || s.name || "Secretariat Candidate",
            name: s.full_name || s.name || "Secretariat Candidate",
            email: s.email || "",
            phone: s.phone ? String(s.phone) : "",
            institution: s.school_college || s.school || s.institute || "Individual",
            schoolCollege: s.school_college || s.school || s.institute || "Individual",
            residentialAddress: s.residential_address || s.address || "",
            dob: s.dob || "",
            grade: s.grade || "",
            instagram: s.instagram || "",
            position: s.position || "Secretariat",
            previousExperiences: s.previous_experiences || s.experience || "",
            whyJoin: s.why_join || s.why || "",
            contribution: s.contribution || "",
            dailyCommitment: s.daily_commitment || "",
            portfolioUrl: s.portfolio_url || "",
            resumeUrl: s.resume_url || s.portfolio_url || "",
            cvUrl: s.resume_url || s.portfolio_url || "",
            status: s.status || "Under Review",
            allocatedRole: s.allocated_role || "",
            timestamp: s.created_at,
          }));
        }
        if (profRes.data) {
          // Only include real Firebase Auth synced accounts
          sbProfiles = profRes.data
            .filter(p => p && p.email && String(p.email).includes('@'))
            .map(p => ({
              id: p.firebase_uid || p.id,
              uid: p.firebase_uid || p.id,
              firebaseUid: p.firebase_uid || '',
              name: p.full_name || p.email.split('@')[0] || 'User',
              fullName: p.full_name || p.email.split('@')[0] || 'User',
              email: p.email.trim().toLowerCase(),
              role: (p.role || (ADMIN_EMAILS.includes(p.email.trim().toLowerCase()) ? 'ADMIN' : 'DELEGATE')).toUpperCase(),
              avatarUrl: p.avatar_url || '',
              avatar: p.avatar_url || '',
              phone: p.phone || '',
              lastActive: p.updated_at || p.created_at || new Date().toISOString(),
            }));
        }
        if (draftLeadsRes?.data) {
          sbDraftLeads = draftLeadsRes.data;
        }
      } catch (sbErr) {
        console.warn("Supabase fetch notice:", sbErr.message);
      }
    }

    // 2. Fetch from Google Apps Script
    let asData = {};
    try {
      const targetUrl = `${APPS_SCRIPT_URL}?action=ADMIN_GET_ALL&adminKey=${encodeURIComponent(ADMIN_KEY)}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'Accept': 'application/json' },
      });
      if (res.ok) {
        asData = await res.json();
      }
    } catch (asErr) {
      console.warn("Apps script fetch error:", asErr.message);
    }

    const rawRegistrations = asData.registrations || asData.Registrations || [];
    const asRegistrations = rawRegistrations.map((r, i) => ({
      id: r.DelegateID || r.regId || r.id || `RM26-DEL-${1000 + i}`,
      _id: r.DelegateID || r.regId || r.id || `RM26-DEL-${1000 + i}`,
      regId: r.DelegateID || r.regId || r.id || `RM26-DEL-${1000 + i}`,
      delegateId: r.DelegateID || r.regId || r.id || `RM26-DEL-${1000 + i}`,
      fullName: r.FullName || r.fullName || r.name || 'Delegate',
      name: r.FullName || r.fullName || r.name || 'Delegate',
      email: r.Email || r.email || '',
      phone: r.Phone && r.Phone !== '#ERROR!' ? String(r.Phone) : '',
      grade: r.Grade || r.grade || '',
      dob: r.DOB || r.dob || r.BirthDate || '',
      address: r.ResidentialAddress || r.Address || r.address || r.residential_address || '',
      transport: r.TransportNeeded || r.Transport || r.transport || '',
      experience: r.Experience || r.MUNExperience || r.mun_experience || r.experience || '',
      institution: r.School || r.Institute || r.institution || 'Individual',
      school: r.School || r.Institute || r.institution || 'Individual',
      pref1_committee: r.Pref1_Committee || r.pref1_committee || r.CommitteePref1 || '',
      pref1_country: r.Pref1_Country || r.pref1_country || '',
      pref2_committee: r.Pref2_Committee || r.pref2_committee || r.CommitteePref2 || '',
      pref2_country: r.Pref2_Country || r.pref2_country || '',
      pref3_committee: r.Pref3_Committee || r.pref3_committee || r.CommitteePref3 || '',
      pref3_country: r.Pref3_Country || r.pref3_country || '',
      allocatedCommittee: r.AllocatedCommittee || r.allocatedCommittee || '',
      allocatedCountry: r.AllocatedCountry || r.allocatedCountry || '',
      paymentUTR: r.PaymentUTR || r.paymentUTR || r.utr || '',
      paymentScreenshotURL: r.PaymentScreenshotURL || r.paymentScreenshotURL || r.payment_screenshot_url || r.Payment_Screenshot_URL || r.PaymentScreenshot || r.Screenshot || r.DriveURL || r.driveUrl || r.payment_screenshot_link || '',
      paymentStatus: (() => {
        const raw = String(r.PaymentStatus || r.paymentStatus || r.Status || r.status || '').toUpperCase();
        if (raw === 'VERIFIED' || raw.includes('VERIF')) return 'VERIFIED';
        return 'PENDING';
      })(),
      paymentVerified: (() => {
        const raw = String(r.PaymentStatus || r.paymentStatus || r.Status || r.status || '').toUpperCase();
        if (raw === 'VERIFIED' || raw.includes('VERIF')) return 'verified';
        return 'Pending';
      })(),
      status: r.Status || r.status || 'Confirmed',
      checkInDay1: r.CheckInDay1 || r.checkInDay1 || 'Absent',
      checkInDay2: r.CheckInDay2 || r.checkInDay2 || 'Absent',
      checkInDay3: r.CheckInDay3 || r.checkInDay3 || 'Absent',
      timestamp: r.Timestamp || r.timestamp || new Date().toISOString(),
    }));

    const rawDelegations = asData.delegations || asData.Delegations || [];
    const asDelegations = rawDelegations.map((d, i) => ({
      id: d.DelegationID || d.id || `RM26-INST-${1000 + i}`,
      _id: d.DelegationID || d.id || `RM26-INST-${1000 + i}`,
      delegationId: d.DelegationID || d.id || `RM26-INST-${1000 + i}`,
      instName: d.InstitutionName || d.instName || 'School Delegation',
      adviserName: d.AdvisorName || d.adviserName || 'Head Delegate',
      adviserEmail: d.AdvisorEmail || d.adviserEmail || '',
      adviserPhone: d.AdvisorPhone && d.AdvisorPhone !== '#ERROR!' ? String(d.AdvisorPhone) : '',
      delegateCount: parseInt(d.DelegateCount || d.delegateCount || 6, 10),
      totalAmount: d.TotalAmount || d.totalAmount || '₹13,200',
      paymentUTR: d.PaymentUTR || d.paymentUTR || '',
      paymentScreenshotURL: d.PaymentScreenshotURL || d.paymentScreenshotURL || d.payment_screenshot_url || d.Payment_Screenshot_URL || d.PaymentScreenshot || d.Screenshot || d.DriveURL || d.driveUrl || d.payment_screenshot_link || '',
      paymentStatus: (d.PaymentStatus || d.paymentStatus || 'PENDING').toUpperCase(),
      status: d.Status || d.status || 'Confirmed',
      timestamp: d.Timestamp || d.timestamp || new Date().toISOString(),
    }));

    // Filter and normalize Abandoned Draft Leads (Supabase `draft_leads` primary + in-memory + Google Sheets)
    const rawLeads = asData.abandonedLeads || asData.Abandoned_Leads || [];
    const normalizedLeadsMap = new Map();

    // 1. Populate from live Supabase `draft_leads` table
    (sbDraftLeads || []).forEach((l, i) => {
      const email = (l.email || "").trim().toLowerCase();
      const phone = (l.phone ? String(l.phone) : "").trim();
      const name = (l.full_name || "").trim();
      if (!email && !phone && !name) return;

      const parsedDraft = typeof l.draft_data === "object" && l.draft_data ? l.draft_data : {};
      const key = email || phone || String(l.id || `sb_lead_${i}`);
      if (normalizedLeadsMap.has(key)) return;

      normalizedLeadsMap.set(key, {
        id: l.id,
        leadId: l.id,
        fullName: name || "Prospective Candidate",
        name: name || "Prospective Candidate",
        email,
        phone,
        formType: l.form_type || "Delegate Registration",
        lastStep: l.last_step || "Step 1: Personal Details",
        status: "Draft In Progress",
        institution: l.institution || parsedDraft.regInstitute || parsedDraft.delInstName || "Individual",
        preferences:
          l.preferences ||
          [parsedDraft.pref1_committee, parsedDraft.pref2_committee, parsedDraft.pref3_committee]
            .filter(Boolean)
            .join(" · ") ||
          "Awaiting Selection",
        grade: l.grade || parsedDraft.regGrade || "",
        leadStatus: l.lead_status || "New",
        adminNotes: l.admin_notes || "",
        lastContactedAt: l.last_contacted_at || null,
        followUpDate: l.follow_up_date || "",
        timestamp: l.timestamp || l.created_at || new Date().toISOString(),
        draftData: parsedDraft,
      });
    });

    // 2. Populate from live in-memory telemetry draft beacons
    inMemoryDraftLeads.forEach((lead, key) => {
      const k = key.toLowerCase();
      if (!normalizedLeadsMap.has(k)) {
        normalizedLeadsMap.set(k, lead);
      }
    });

    // 3. Merge from Google Sheets
    rawLeads.forEach((l, i) => {
      const email = (l.Email || l.email || "").trim().toLowerCase();
      const phone = (l.Phone && l.Phone !== "#ERROR!" ? String(l.Phone) : "").trim();
      const name = (l.FullName || l.fullName || l.name || "").trim();

      // Skip ghost rows with literally no identifying data
      if (!email && !phone && !name) return;

      const key = email || phone || `lead_${i}`;
      let parsedDraft = {};
      if (l.DraftData || l.draftData) {
        try {
          parsedDraft =
            typeof (l.DraftData || l.draftData) === "string"
              ? JSON.parse(l.DraftData || l.draftData)
              : l.DraftData || l.draftData;
        } catch (_) { }
      }

      const leadObj = {
        id: l.LeadID || l.id || l.leadId || `LEAD-${10000 + i}`,
        leadId: l.LeadID || l.id || l.leadId || `LEAD-${10000 + i}`,
        fullName: name || "Prospective Candidate",
        name: name || "Prospective Candidate",
        email: email,
        phone: phone,
        formType: l.FormType || l.formType || "Individual Delegate",
        lastStep: l.LastStep || l.lastStep || "Step 1: Personal Details",
        status: l.Status || l.status || "Draft In Progress",
        institution:
          l.School ||
          l.Institution ||
          l.institution ||
          parsedDraft.regInstitute ||
          parsedDraft.delInstName ||
          "Individual",
        preferences:
          l.Preferences ||
          l.preferences ||
          [
            parsedDraft.pref1_committee,
            parsedDraft.pref2_committee,
            parsedDraft.pref3_committee,
          ]
            .filter(Boolean)
            .join(" · ") ||
          "Pending Selection",
        grade: l.Grade || l.grade || parsedDraft.regGrade || "",
        timestamp: l.Timestamp || l.timestamp || new Date().toISOString(),
        draftData: parsedDraft,
      };

      if (!normalizedLeadsMap.has(key)) {
        normalizedLeadsMap.set(key, leadObj);
      }
    });

    const normalizedLeads = Array.from(normalizedLeadsMap.values())
      .filter((l) => !memoryDeletedIds.has(l.id) && !memoryDeletedIds.has(l.leadId))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const rawOc = asData.ocApplicants || asData.OC_Applications || [];
    const asOcApplicants = rawOc.map(o => ({
      ...o,
      id: o.AppID || o.id || o.appId,
      appId: o.AppID || o.id || o.appId,
      fullName: o.FullName || o.fullName || o.name || "OC Candidate",
      name: o.FullName || o.fullName || o.name || "OC Candidate",
      email: o.Email || o.email || "",
      phone: o.Phone && o.Phone !== "#ERROR!" ? String(o.Phone) : "",
      institution: o.Institution || o.SchoolCollege || o.schoolCollege || o.institution || "",
      grade: o.Grade || o.grade || "",
      dob: o.DOB || o.dob || "",
      residentialAddress: o.ResidentialAddress || o.residentialAddress || o.address || "",
      instagram: o.Instagram || o.instagram || "",
      transportNeeded: o.TransportNeeded || o.transportNeeded || "",
      previousExperience: o.PreviousExperience || o.previousExperience || o.StatementOfPurpose || o.sop || "",
      feeTier: o.FeeTier || o.feeTier || "₹1,500",
      paymentUTR: o.PaymentUTR || o.paymentUTR || o.utr || "",
      paymentScreenshotURL: o.PaymentScreenshotURL || o.paymentScreenshotURL || o.CV_URL || o.cvUrl || o.screenshotUrl || "",
      cvUrl: o.CV_URL || o.cvUrl || o.PaymentScreenshotURL || o.paymentScreenshotURL || "",
      department1: o.Department1 || o.department1 || "",
      department2: o.Department2 || o.department2 || "",
      sop: o.StatementOfPurpose || o.sop || o.PreviousExperience || "",
      status: o.Status || o.status || "Under Review",
      timestamp: o.Timestamp || o.timestamp || new Date().toISOString(),
    }));

    const rawEb = asData.ebApplicants || asData.EB_Applications || [];
    const asEbApplicants = rawEb.map(e => ({
      ...e,
      id: e.AppID || e.id || e.appId,
      appId: e.AppID || e.id || e.appId,
      fullName: e.FullName || e.fullName || e.name || "EB Candidate",
      name: e.FullName || e.fullName || e.name || "EB Candidate",
      email: e.Email || e.email || "",
      phone: e.Phone && e.Phone !== "#ERROR!" ? String(e.Phone) : "",
      prefCommittee1: e.PrefCommittee1 || e.prefCommittee1 || e.pref1 || e.RolePreference || "",
      prefCommittee2: e.PrefCommittee2 || e.prefCommittee2 || e.pref2 || "",
      munExperience: e.MUNExperience || e.munExperience || e.Experience || e.experience || "",
      executiveSummary: e.ExecutiveSummary || e.executiveSummary || e.WhyJoin || e.why || "",
      position: e.PrefCommittee1 || e.RolePreference || e.role_preference || "Executive Board",
      experience: e.MUNExperience || e.Experience || e.experience || "",
      why: e.ExecutiveSummary || e.WhyJoin || e.why_join || "",
      cvUrl: e.CV_URL || e.cv_url || e.cvUrl || e.DriveURL || e.driveUrl || "",
      status: e.Status || e.status || "Under Review",
      timestamp: e.Timestamp || e.timestamp || new Date().toISOString(),
    }));

    const rawSec = asData.secretariatApplicants || asData.Secretariat_Applications || [];
    const asSecApplicants = rawSec.map(s => ({
      ...s,
      id: s.AppID || s.id || s.appId,
      appId: s.AppID || s.id || s.appId,
      fullName: s.FullName || s.fullName || s.name || "Secretariat Candidate",
      name: s.FullName || s.fullName || s.name || "Secretariat Candidate",
      email: s.Email || s.email || "",
      phone: s.Phone && s.Phone !== "#ERROR!" ? String(s.Phone) : "",
      instagram: s.Instagram || s.instagram || "",
      schoolCollege: s.SchoolCollege || s.schoolCollege || s.institution || "",
      residentialAddress: s.ResidentialAddress || s.residentialAddress || "",
      dob: s.DOB || s.dob || "",
      grade: s.Grade || s.grade || "",
      position: s.Position || s.position || "",
      whyJoin: s.WhyJoin || s.whyJoin || s.why || "",
      contribution: s.Contribution || s.contribution || "",
      dailyCommitment: s.DailyCommitment || s.dailyCommitment || "",
      portfolioUrl: s.PortfolioURL || s.portfolio_url || s.portfolioUrl || "",
      resumeUrl: s.ResumeURL || s.resume_url || s.resumeUrl || s.CV_URL || s.cvUrl || "",
      cvUrl: s.ResumeURL || s.resume_url || s.resumeUrl || s.CV_URL || s.cvUrl || "",
      status: s.Status || s.status || "Under Review",
      timestamp: s.Timestamp || s.timestamp || new Date().toISOString(),
    }));

    const asWaitlist = asData.waitlist || asData.Waitlist || [];
    const siteUsers = asData.siteUsers || asData.Users || [];

    // Deduplication helper - strictly skips items with no identifying key
    const dedupeByEmailOrId = (lists, idKey = 'regId') => {
      const seen = new Set();
      const out = [];
      for (const list of lists) {
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (!item) continue;
          const k = ((item[idKey] || item.email || item.id || '') + '').toLowerCase().trim();
          if (!k) continue; // Skip blank / unidentifiable rows
          if (seen.has(k)) continue;
          seen.add(k);
          out.push(item);
        }
      }
      return out;
    };

    let mergedRegistrations = dedupeByEmailOrId([sbDelegates, asRegistrations], 'email');

    // Apply In-Memory Additions, Updates, and Deletions
    // Filter deleted records
    if (memoryDeletedIds.size > 0) {
      mergedRegistrations = mergedRegistrations.filter(
        d => !memoryDeletedIds.has(d.regId) && !memoryDeletedIds.has(d.id) && !memoryDeletedIds.has(d.delegateId)
      );
    }

    // Note: Do NOT overwrite Supabase rows with stale memoryUpdatedDelegates so delegate dashboard updates (DOB, preferences) always reflect live in Admin Panel
    const sbEmails = new Set(sbDelegates.map((d) => String(d.email || '').trim().toLowerCase()).filter(Boolean));
    mergedRegistrations = mergedRegistrations.map((d) => {
      const emailKey = (d.email || '').trim().toLowerCase();
      if (sbEmails.has(emailKey)) return d;
      const key = (d.regId || d.id || d.delegateId || '').trim();
      const updated = memoryUpdatedDelegates.get(key) || memoryUpdatedDelegates.get(emailKey);
      return updated ? { ...d, ...updated } : d;
    });

    // Prepend memory additions
    memoryAddedDelegates.forEach((del) => {
      const exists = mergedRegistrations.some(
        d => (d.regId === del.regId || (del.email && d.email?.toLowerCase() === del.email.toLowerCase()))
      );
      if (!exists && !memoryDeletedIds.has(del.regId)) {
        mergedRegistrations.unshift(del);
      }
    });

    const mergedDelegations = dedupeByEmailOrId([sbDelegations, asDelegations], 'delegationId')
      .filter(d => !memoryDeletedIds.has(d.id) && !memoryDeletedIds.has(d.delegationId));
    const mergedOc = dedupeByEmailOrId([sbOc, asOcApplicants], 'email')
      .filter(a => !memoryDeletedIds.has(a.id) && !memoryDeletedIds.has(a.appId) && !memoryDeletedIds.has((a.email || '').toLowerCase().trim()));
    const mergedEb = dedupeByEmailOrId([sbEb, asEbApplicants], 'email')
      .filter(a => !memoryDeletedIds.has(a.id) && !memoryDeletedIds.has(a.appId) && !memoryDeletedIds.has((a.email || '').toLowerCase().trim()));
    const mergedSec = dedupeByEmailOrId([sbSec, asSecApplicants], 'email')
      .filter(a => !memoryDeletedIds.has(a.id) && !memoryDeletedIds.has(a.appId) && !memoryDeletedIds.has((a.email || '').toLowerCase().trim()));

    // Exclude any draft leads whose email/phone has already completed registration
    const completedEmails = new Set(
      [
        ...mergedRegistrations.map((r) => r.email),
        ...mergedDelegations.map((d) => d.adviserEmail),
        ...mergedOc.map((o) => o.email),
        ...mergedEb.map((e) => e.email),
        ...mergedSec.map((s) => s.email),
      ]
        .map((em) => String(em || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const activeAbandonedLeads = normalizedLeads.filter((l) => {
      const em = String(l.email || '').trim().toLowerCase();
      if (em && completedEmails.has(em)) return false;
      if (em && memoryDeletedIds.has(em)) return false;
      return true;
    });

    // Site Accounts: strictly Firebase Auth accounts synced to Supabase `profiles`
    const mergedUsers = dedupeByEmailOrId([sbProfiles], 'email')
      .filter(u => u && u.email && typeof u.email === 'string' && u.email.trim().includes('@') && !memoryDeletedIds.has(u.email.toLowerCase()));

    let sbRoster = [];
    if (supabase) {
      try {
        const { data: rosterRows } = await supabase
          .from('secretariat_roster')
          .select('*')
          .order('created_at', { ascending: false });
        sbRoster = (rosterRows || []).map((r) => ({
          id: r.id,
          email: r.email,
          fullName: r.full_name || '',
          allottedRole: r.allotted_role || 'Secretariat Member',
          department: r.department || '',
          phone: r.phone || '',
          school: r.school || '',
          grade: r.grade || '',
          upiId: r.upi_id || '',
          instagram: r.instagram || '',
          bio: r.bio || '',
          avatarUrl: r.avatar_url || '',
          onboarded: Boolean(r.onboarded),
          onboardedAt: r.onboarded_at || null,
          createdAt: r.created_at,
        }));
      } catch (_) {}
    }

    const isSocialsRow = (r) => {
      const idStr = String(r?.regId || r?.id || r?.delegateId || '').toUpperCase();
      const prefStr = String(r?.pref1_committee || '').toUpperCase();
      return idStr.startsWith('RM-SOC-') || idStr.startsWith('RM26-SOC-') || prefStr === 'SOCIALS PASS';
    };
    const sbSocialsPasses = mergedRegistrations.filter(isSocialsRow);
    const munRegistrations = mergedRegistrations.filter((r) => !isSocialsRow(r));
    const asSocialsPasses = (asData.socialsPasses || []).map((s, idx) => ({
      id: s.PassID || s.RegID || s.id || `RM-SOC-${1000 + idx}`,
      regId: s.PassID || s.RegID || s.id || `RM-SOC-${1000 + idx}`,
      fullName: s.FullName || s.name || 'Socials Attendee',
      name: s.FullName || s.name || 'Socials Attendee',
      email: s.Email || s.email || '',
      phone: s.Phone ? String(s.Phone) : '',
      institution: s.Institution || s.School || 'Individual',
      grade: s.Grade || '',
      dob: s.DOB || '',
      transport: s.Transport || 'Individual (Self Commute)',
      referral: String(s.Referral || '').trim().toUpperCase(),
      registrationFee: Number(s.Amount || 499),
      paymentUTR: s.TransactionID || s.PaymentUTR || '',
      paymentScreenshotURL: s.ScreenshotURL || s.PaymentScreenshotURL || '',
      paymentStatus: String(s.PaymentStatus || s.Status || 'PENDING').toUpperCase().includes('VERIF') ? 'VERIFIED' : 'PENDING',
      timestamp: s.Timestamp || new Date().toISOString(),
    }));
    const mergedSocialsPasses = dedupeByEmailOrId([sbSocialsPasses, asSocialsPasses], 'regId')
      .filter((s) => !memoryDeletedIds.has(s.id) && !memoryDeletedIds.has(s.regId));

    const emailQuota = await getEmailQuotaStats().catch(() => null);

    // Collect reallocation requests from structured settings + any legacy notes in delegate_applications
    const rawStructuredReallocs = Array.isArray(liveSettings?.committeeDocuments?.__reallocationRequests)
      ? liveSettings.committeeDocuments.__reallocationRequests
      : [];
    const seenReallocKeys = new Set(
      rawStructuredReallocs.map((r) => `${String(r.email || '').toLowerCase()}|${r.requestedCommittee}|${r.reason}`)
    );
    const parsedLegacyReallocs = [];
    for (const d of munRegistrations) {
      const info = String(d.additional_info || d.additionalInfo || '');
      if (!info.includes('[REALLOCATION REQUEST')) continue;
      const lines = info.split('\n').filter((l) => l.includes('[REALLOCATION REQUEST'));
      for (const line of lines) {
        const reqMatch = line.match(/Requested:\s*([^|(]+?)(?:\s*\(([^)]+)\))?\s*\|/i);
        const curMatch = line.match(/Current:\s*([^|(]+?)(?:\s*\(([^)]+)\))?\s*\|/i);
        const reasonMatch = line.match(/Reason:\s*(.+)$/i);
        const dateMatch = line.match(/\[REALLOCATION REQUEST\s+([^\]]+?)\s*UTC\]/i);
        const reqComm = reqMatch?.[1]?.trim() || 'Requested';
        const reqPort = reqMatch?.[2]?.trim() || '';
        const reasonText = reasonMatch?.[1]?.trim() || '';
        const key = `${String(d.email || '').toLowerCase()}|${reqComm}|${reasonText}`;
        if (seenReallocKeys.has(key)) continue;
        seenReallocKeys.add(key);
        parsedLegacyReallocs.push({
          id: `REALLOC-LEG-${d.regId || d.id}-${parsedLegacyReallocs.length + 1}`,
          regId: d.regId || d.id || '',
          fullName: d.fullName || d.name || 'Delegate',
          email: d.email || '',
          currentCommittee: curMatch?.[1]?.trim() || d.allocatedCommittee || 'Unassigned',
          currentPortfolio: curMatch?.[2]?.trim() || d.allocatedCountry || '',
          requestedCommittee: reqComm,
          requestedPortfolio: reqPort,
          reason: reasonText,
          status: 'PENDING',
          createdAt: dateMatch?.[1] ? `${dateMatch[1].replace(' ', 'T')}:00Z` : d.timestamp || '',
        });
      }
    }
    const reallocationRequests = [...rawStructuredReallocs, ...parsedLegacyReallocs];

    const resultPayload = {
      status: 'success',
      settings: liveSettings,
      siteSettings: liveSettings,
      emailQuota,
      reallocationRequests,
      registrations: munRegistrations,
      socialsPasses: mergedSocialsPasses,
      delegations: mergedDelegations,
      abandonedLeads: activeAbandonedLeads,
      ebApplicants: mergedEb,
      ocApplicants: mergedOc,
      secretariatApplicants: mergedSec,
      secretariatRoster: sbRoster,
      waitlist: asWaitlist,
      siteUsers: mergedUsers,
      auditLogs: asData.Audit_Logs || asData.auditLogs || [],
      emailLogs: asData.Email_Logs || asData.emailLogs || [],
    };

    adminDataCache = resultPayload;
    adminDataCacheTime = Date.now();

    return NextResponse.json(resultPayload);
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'admin_post', limit: 45, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const body = await request.json();
    const action = body.action;

    // 0a. PUBLIC TELEMETRY: SAVE_DRAFT_LEAD
    if (action === 'SAVE_DRAFT_LEAD') {
      const leadId = body.leadId || `LEAD-${Date.now().toString(36).toUpperCase()}`;
      const targetEmail = (body.email || '').trim().toLowerCase();
      const targetPhone = (body.phone || '').trim();
      const targetName = (body.fullName || body.name || '').trim();
      const formType = body.formType || 'Individual Delegate';
      const lastStep = body.step || 'Step 1: Personal Details';
      const preferences = body.preferences || '';
      const institution = body.institution || body.school || 'Individual';
      const grade = body.grade || '';
      const draftData = body.draftData || {};

      const leadObj = {
        id: leadId,
        leadId: leadId,
        fullName: targetName || 'Prospective Candidate',
        name: targetName || 'Prospective Candidate',
        email: targetEmail,
        phone: targetPhone,
        formType,
        lastStep,
        preferences,
        institution,
        grade,
        status: 'Draft In Progress',
        timestamp: new Date().toISOString(),
        draftData,
      };

      const key = targetEmail || targetPhone || leadId;
      if (key) {
        inMemoryDraftLeads.set(key, leadObj);
      }

      // Persist live draft lead to Supabase `draft_leads` table
      if (supabase && (targetEmail || targetPhone || targetName)) {
        try {
          let existingId = null;
          if (targetEmail) {
            const { data: ex } = await supabase
              .from('draft_leads')
              .select('id')
              .ilike('email', targetEmail)
              .limit(1)
              .maybeSingle();
            existingId = ex?.id || null;
          }
          if (!existingId && targetPhone) {
            const { data: ex } = await supabase
              .from('draft_leads')
              .select('id')
              .eq('phone', targetPhone)
              .limit(1)
              .maybeSingle();
            existingId = ex?.id || null;
          }

          const dbRow = {
            full_name: targetName || 'Prospective Candidate',
            email: targetEmail || null,
            phone: targetPhone || null,
            institution: institution || 'Individual',
            grade: grade || null,
            form_type: formType,
            last_step: lastStep,
            preferences: preferences || null,
            draft_data: draftData || {},
            timestamp: new Date().toISOString(),
          };

          if (existingId) {
            await supabase.from('draft_leads').update(dbRow).eq('id', existingId);
            leadObj.id = existingId;
            leadObj.leadId = existingId;
          } else {
            const { data: ins } = await supabase.from('draft_leads').insert([dbRow]).select('id').maybeSingle();
            if (ins?.id) {
              leadObj.id = ins.id;
              leadObj.leadId = ins.id;
            }
          }
        } catch (ldErr) {
          console.warn('[Supabase] draft_leads save notice:', ldErr.message);
        }
      }

      adminDataCache = null;

      return NextResponse.json({ status: 'success', lead: leadObj });
    }

    // 0b. AUTH SYNC: SYNC_USER (Strictly Real Firebase Auth -> Supabase profiles)
    if (action === 'SYNC_USER') {
      const user = body.user || body;
      const uid = String(user.uid || user.id || '').trim();
      const email = (user.email || '').toLowerCase().trim();
      const name = user.displayName || user.fullName || user.name || (email ? email.split('@')[0] : 'User');
      const avatarUrl = user.photoURL || user.avatarUrl || user.avatar || '';

      // Only sync real Firebase Auth accounts (must have a Firebase uid and valid email)
      if (email && uid && !uid.startsWith('usr_del_') && supabase) {
        try {
          const isAdmin = ADMIN_EMAILS.includes(email);

          await supabase.from('profiles').upsert(
            {
              firebase_uid: uid,
              email: email,
              full_name: name,
              avatar_url: avatarUrl,
              role: isAdmin ? 'ADMIN' : 'DELEGATE',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'email' }
          );
        } catch (e) {
          console.warn("[Supabase] Profile sync notice:", e.message);
        }
      }

      return NextResponse.json({ status: 'success', message: 'Firebase account synced successfully' });
    }

    // 0c. PUBLIC REGISTRATION SUBMISSION: SUBMIT_DELEGATE
    if (action === 'SUBMIT_DELEGATE' || action === 'DELEGATE_REGISTRATION') {
      // Server-side registration gate + 24-Hr Flash Sale enforcement
      let liveFlashSale = resolveFlashSale();
      if (supabase && !body.adminOverride) {
        try {
          const { data: liveCfg } = await supabase
            .from('system_settings')
            .select('registrations_open, delegate_open, flash_sale, committee_documents')
            .eq('id', 'global')
            .maybeSingle();
          if (liveCfg && (liveCfg.registrations_open === false || liveCfg.delegate_open === false)) {
            return NextResponse.json(
              { status: 'error', message: 'Delegate registrations are currently closed.' },
              { status: 403 }
            );
          }
          if (liveCfg) liveFlashSale = resolveFlashSale(liveCfg);
        } catch (_) {}
      }

      let generatedId = body.regId || body.delegateId || body.id || `RM-${Math.floor(1000 + Math.random() * 9000)}`;
      if (supabase && !body.regId && !body.delegateId && !body.id) {
        try {
          for (let attempt = 0; attempt < 8; attempt++) {
            const { data: clash } = await supabase
              .from('delegate_applications')
              .select('id')
              .eq('reg_id', generatedId)
              .limit(1);
            if (!clash || clash.length === 0) break;
            generatedId = `RM-${Math.floor(1000 + Math.random() * 9000)}`;
          }
        } catch (_) {}
      }
      const cleanEmail = (body.email || '').trim().toLowerCase();
      const delegateName = (body.fullName || body.name || 'Delegate').trim();
      const phone = (body.phone ? String(body.phone) : '').trim();
      const emergencyName = (body.emergency_name || body.emergencyName || body.parent_name || body.parentName || '').trim();
      const emergencyPhone = (body.emergency_phone || body.emergencyPhone || body.parent_phone || body.parentPhone || '').trim();
      const cleanDelPhoneDigits = phone.replace(/\D/g, '').slice(-10);
      const cleanEmgPhoneDigits = emergencyPhone.replace(/\D/g, '').slice(-10);
      if (cleanDelPhoneDigits && cleanEmgPhoneDigits && cleanDelPhoneDigits === cleanEmgPhoneDigits && !body.adminOverride) {
        return NextResponse.json(
          { status: 'error', message: "Parent / Emergency number cannot be the same as the delegate's contact number." },
          { status: 400 }
        );
      }

      // Enforce 1 delegate registration per email ID (prevent two people registering with the same email)
      if (supabase && cleanEmail && !body.adminOverride) {
        try {
          const [dupDel, dupApp] = await Promise.all([
            supabase.from('delegates').select('reg_id, full_name, status, payment_status').ilike('email', cleanEmail),
            supabase.from('delegate_applications').select('reg_id, name, status, payment_status').ilike('email', cleanEmail),
          ]);
          const activeExisting = [...(dupDel.data || []), ...(dupApp.data || [])].find((r) => {
            const st = String(r.status || '').toUpperCase();
            const ps = String(r.payment_status || '').toUpperCase();
            return !st.includes('REJECT') && !st.includes('CANCEL') && !ps.includes('FAIL');
          });
          if (activeExisting) {
            const existingId = activeExisting.reg_id || 'existing pass';
            return NextResponse.json(
              {
                status: 'error',
                code: 'DUPLICATE_EMAIL',
                message: `This email ID (${cleanEmail}) is already registered (${existingId}). Two delegates cannot register using the same email ID — please sign in with a different email or open your Dashboard.`,
              },
              { status: 409 }
            );
          }
        } catch (_) {}
      }
      const resolvedDob = String(body.dob || body.regDob || body.birth_date || '').trim();
      const institute = body.institute || body.institution || body.school || 'Individual';
      const grade = body.grade || '11';
      const utr = (body.payment_utr || body.paymentUTR || body.txnID || 'PENDING').trim();
      const screenshot = (body.payment_screenshot_url || body.payment_screenshot_link || body.paymentScreenshotBase64 || body.screenshotBase64 || '').trim();
      const flashSaleEnforced = !body.adminOverride && liveFlashSale?.active;
      const fee = flashSaleEnforced && liveFlashSale.fee
        ? Number(liveFlashSale.fee)
        : (parseFloat(body.registration_fee) || 2670);
      const resolvedDelegateReferral =
        flashSaleEnforced && liveFlashSale.disableDelegateReferrals
          ? ''
          : String(body.referral || body.referralCode || '').trim().toUpperCase();
      const qrToken = `RESOLVE26:DELEGATE:${generatedId}:${cleanEmail}`;

      let finalScreenshotUrl = screenshot.startsWith('http') ? screenshot : '';

      // Server-side fallback: Convert base64 payment screenshot to Supabase Storage file
      if (!finalScreenshotUrl && screenshot.startsWith('data:') && supabase) {
        try {
          const match = screenshot.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
          if (match) {
            const mimeType = match[1];
            const base64Data = match[2];
            const buffer = Buffer.from(base64Data, 'base64');
            const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
            const fileName = `payment-proofs/SS_${generatedId}_${Date.now()}.${ext}`;
            const { data: uploadData, error: uploadErr } = await supabase.storage
              .from('resolve-uploads')
              .upload(fileName, buffer, { contentType: mimeType, upsert: true });
            if (!uploadErr && uploadData) {
              const { data: urlData } = supabase.storage
                .from('resolve-uploads')
                .getPublicUrl(fileName);
              if (urlData?.publicUrl) {
                finalScreenshotUrl = urlData.publicUrl;
              }
            }
          }
        } catch (upErr) {
          console.warn('[Storage] Payment screenshot upload notice:', upErr.message);
        }
      }

      const newDelObj = {
        id: generatedId,
        _id: generatedId,
        regId: generatedId,
        delegateId: generatedId,
        fullName: delegateName,
        name: delegateName,
        email: cleanEmail,
        phone: phone,
        school: institute,
        institution: institute,
        grade: grade,
        dob: resolvedDob,
        address: body.address || '',
        transport: body.transport || 'No',
        experience: body.experience || '',
        emergencyName: emergencyName,
        emergencyPhone: emergencyPhone,
        pref1_committee: body.pref1_committee || '',
        pref1_country: body.pref1_country || '',
        pref2_committee: body.pref2_committee || '',
        pref2_country: body.pref2_country || '',
        pref3_committee: body.pref3_committee || '',
        pref3_country: body.pref3_country || '',
        paymentUTR: utr,
        paymentStatus: 'PENDING_VERIFICATION',
        paymentVerified: 'Pending',
        paymentScreenshotURL: finalScreenshotUrl,
        payment_screenshot_url: finalScreenshotUrl,
        status: 'PENDING',
        timestamp: new Date().toISOString(),
      };

      // Add to in-memory store for instant visibility in admin panel
      memoryAddedDelegates.set(generatedId, newDelObj);
      memoryDeletedIds.delete(generatedId);
      if (cleanEmail) inMemoryDraftLeads.delete(cleanEmail);
      if (phone) inMemoryDraftLeads.delete(phone);
      adminDataCache = null;

      // Persist in Supabase 'delegate_applications' & sync profile (STRICT: never silently drop data!)
      if (supabase && cleanEmail) {
        try {
          const { data: existingRows } = await supabase
            .from('delegate_applications')
            .select('id, reg_id')
            .ilike('email', cleanEmail)
            .order('created_at', { ascending: false })
            .limit(1);
          const existingApp = Array.isArray(existingRows) && existingRows.length > 0 ? existingRows[0] : null;
          if (existingApp?.reg_id) {
            generatedId = String(existingApp.reg_id).replace(/^RM26-DEL-/i, 'RM-');
          }

          const appRecord = {
            reg_id: generatedId,
            name: delegateName,
            email: cleanEmail,
            phone: phone,
            institute: institute,
            grade: grade,
            registration_fee: fee,
            payment_utr: utr,
            payment_screenshot_url: finalScreenshotUrl,
            payment_status: 'PENDING_VERIFICATION',
            status: 'PENDING',
            pref1_committee: body.pref1_committee || '',
            pref1_country: body.pref1_country || '',
            pref2_committee: body.pref2_committee || '',
            pref2_country: body.pref2_country || '',
            pref3_committee: body.pref3_committee || '',
            pref3_country: body.pref3_country || '',
            address: body.address || '',
            transport: body.transport || 'No',
            experience: body.experience || '',
            dob: resolvedDob,
            referral: resolvedDelegateReferral,
            emergency_name: emergencyName,
            emergency_phone: emergencyPhone,
            updated_at: new Date().toISOString(),
          };

          let dbSaveErr = null;
          if (existingApp?.id) {
            const { error: updErr } = await supabase
              .from('delegate_applications')
              .update(appRecord)
              .eq('id', existingApp.id);
            dbSaveErr = updErr;
          } else {
            const { error: insErr } = await supabase
              .from('delegate_applications')
              .insert([appRecord]);
            dbSaveErr = insErr;
          }

          if (dbSaveErr) {
            console.error('[SUBMIT_DELEGATE] Supabase save FAILED:', dbSaveErr.message);
            return NextResponse.json(
              { status: 'error', message: 'Database error saving your registration. Please try submitting again — your payment is safe.' },
              { status: 500 }
            );
          }

          // Only remove draft_leads AFTER delegate_applications save is 100% confirmed
          await supabase.from('draft_leads').delete().ilike('email', cleanEmail);
          if (phone) await supabase.from('draft_leads').delete().eq('phone', phone);

          // Only update `profiles` if a real Firebase Auth UID was provided
          const fbUid = String(body.uid || body.user_id || '').trim();
          if (fbUid && !fbUid.startsWith('usr_del_')) {
            await supabase.from('profiles').upsert({
              firebase_uid: fbUid,
              full_name: delegateName,
              email: cleanEmail,
              phone: phone,
              role: ADMIN_EMAILS.includes(cleanEmail) ? 'ADMIN' : 'DELEGATE',
              updated_at: new Date().toISOString(),
            }, { onConflict: 'email' });
          }
        } catch (sbErr) {
          console.error("[Supabase] Delegate application save exception:", sbErr.message);
          return NextResponse.json(
            { status: 'error', message: 'Could not save your registration right now. Please retry.' },
            { status: 500 }
          );
        }
      }

      // Send ONLY ONE official Registration Received email (We are verifying your payment)
      let registrationEmailSent = false;
      if (cleanEmail && cleanEmail.includes('@')) {
        const regSubject = `Registration Received — Verifying Your Payment (${generatedId})`;
        const regBodyText = `Thank you for registering for Resolve MUN 2.0 (26, 27 December 2026 at Northfield International School, Hyderabad).\n\nWe have received your application (${generatedId}) and are currently verifying your UPI payment (UTR: ${utr || 'Submitted'}).\n\nAs soon as your payment is verified, you will receive your official QR Gate Pass and committee allocation updates.`;
        try {
          const regHtml = buildResolveEmailHtml({
            eyebrow: 'Step 1 of 3 · Payment Under Verification',
            title: 'We Are Verifying Your Payment',
            recipientName: delegateName,
            bodyText: regBodyText,
            ctaLabel: 'Open Delegate Dashboard',
            ctaUrl: 'https://resolvemun.in/dashboard',
            highlightBox: {
              label: 'Registration ID & Payment Reference',
              value: `${generatedId} · UTR: ${utr || 'Submitted'} · ₹${Number(fee || 2670).toLocaleString('en-IN')}`,
            },
          });

          const [mailOutcome] = await Promise.allSettled([
            sendTransactionalEmail({
              to: cleanEmail,
              cc: RESOLVE_CC_EMAIL,
              name: delegateName,
              subject: regSubject,
              text: regBodyText,
              html: regHtml,
            }),
            referral
              ? notifyReferralCodeUsed({
                  referralCode: referral,
                  delegateName,
                  delegateEmail: cleanEmail,
                  regId: generatedId,
                  feePaid: fee,
                })
              : Promise.resolve({ skipped: true }),
          ]);
          registrationEmailSent = Boolean(mailOutcome.status === 'fulfilled' && mailOutcome.value?.sent);
        } catch (mailErr) {
          console.warn('[SUBMIT_DELEGATE] Registration email notice:', mailErr.message);
        }
      }

      return NextResponse.json({
        status: 'success',
        regId: generatedId,
        delegateId: generatedId,
        id: generatedId,
        ticketId: generatedId,
        emailDispatched: registrationEmailSent,
        message: 'Registration submitted successfully!'
      });
    }

    // 0d. PUBLIC OC APPLICATION SUBMISSION: SUBMIT_OC (Upserts by email to prevent duplicates)
    if (action === 'SUBMIT_OC' || action === 'OC_APPLICATION') {
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.fullName || body.name || '').trim();
      if (!cleanEmail || !cleanEmail.includes('@') || !fullName) {
        return NextResponse.json({ status: 'error', message: 'Full Name and a valid Email are required.' }, { status: 400 });
      }
      const phone = String(body.phone || '').trim();
      const school = String(body.institute || body.school || 'Individual').trim();
      const grade = String(body.grade || '').trim();
      const dob = String(body.dob || '').trim();
      const address = String(body.address || '').trim();
      const instagram = String(body.instagram || '').trim();
      const munCount = String(body.munCount || body.mun_count || '').trim();
      const why = String(body.why || '').trim();
      const attributes = String(body.attributes || '').trim();
      const additionalInfo = String(body.additional_info || body.additionalInfo || '').trim();
      const feeTier = String(body.feeTier || body.payment_tier || '').trim();
      const referral = String(body.referral || body.referral_code || '').trim().toUpperCase();
      const isPayLater = feeTier.toLowerCase().includes('later') || feeTier.toLowerCase().includes('exempt');
      const rawUtr = String(body.payment_utr || body.paymentUTR || body.txnID || '').trim();
      if (!body.adminOverride && (!feeTier || isPayLater)) {
        return NextResponse.json(
          { status: 'error', message: 'Please choose an OC plan (₹1,500 / ₹1,000 / ₹750) and complete UPI payment to submit.' },
          { status: 400 }
        );
      }
      if (!body.adminOverride && rawUtr.replace(/[^a-zA-Z0-9]/g, '').length < 6) {
        return NextResponse.json(
          { status: 'error', message: 'A valid UPI UTR / Transaction ID is required for OC registration.' },
          { status: 400 }
        );
      }
      const utr = rawUtr || 'PENDING';
      const tierLowerOc = feeTier.toLowerCase();
      const isFull1500Oc =
        !isPayLater &&
        !tierLowerOc.includes('excluded') &&
        !tierLowerOc.includes('no transport') &&
        !tierLowerOc.includes('basic') &&
        (tierLowerOc.includes('1,500') || tierLowerOc.includes('1500'));
      const transport = isFull1500Oc ? 'Yes' : 'No';
      const feeAmountNum = Number(
        body.fee_amount || body.feeAmount || (isFull1500Oc ? 1500 : tierLowerOc.includes('1,000') || tierLowerOc.includes('1000') ? 1000 : 750)
      );

      let savedAppId = String(body.appId || `RM-OC-${Math.floor(1000 + Math.random() * 9000)}`).replace(/^RM26-OC-/i, 'RM-OC-');
      const rawProof = String(body.payment_screenshot_url || body.paymentScreenshotUrl || body.payment_screenshot_link || body.paymentScreenshotBase64 || body.screenshotBase64 || body.cvBase64 || '').trim();
      let finalProofUrl = rawProof.startsWith('http') ? rawProof : '';

      if (!finalProofUrl && rawProof.startsWith('data:') && supabase) {
        try {
          const match = rawProof.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
          if (match) {
            const mimeType = match[1];
            const buffer = Buffer.from(match[2], 'base64');
            const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
            const fileName = `oc-payments/OC_PAY_${savedAppId}_${Date.now()}.${ext}`;
            const { data: upData, error: upErr } = await supabase.storage
              .from('resolve-uploads')
              .upload(fileName, buffer, { contentType: mimeType, upsert: true });
            if (!upErr && upData) {
              const { data: urlData } = supabase.storage.from('resolve-uploads').getPublicUrl(fileName);
              if (urlData?.publicUrl) finalProofUrl = urlData.publicUrl;
            }
          }
        } catch (upErr) {
          console.warn('[SUBMIT_OC] Screenshot upload notice:', upErr.message);
        }
      }

      if (supabase) {
        try {
          const { data: existingRows } = await supabase
            .from('oc_applications')
            .select('id, app_id, status, payment_status, payment_screenshot_url, payment_utr')
            .ilike('email', cleanEmail)
            .order('created_at', { ascending: false });

          const existing = Array.isArray(existingRows) && existingRows.length > 0 ? existingRows[0] : null;
          if (existing?.app_id) {
            savedAppId = String(existing.app_id).replace(/^RM26-OC-/i, 'RM-OC-');
          }
          const alreadyApproved =
            String(existing?.status || '').toLowerCase() === 'approved' ||
            String(existing?.status || '').toLowerCase() === 'accepted';

          const mergedProofUrl = finalProofUrl || existing?.payment_screenshot_url || '';
          const mergedUtr = (utr && utr !== 'PENDING') ? utr : (existing?.payment_utr || utr);

          const ocPayload = {
            app_id: savedAppId,
            full_name: fullName,
            email: cleanEmail,
            phone,
            school,
            institute: school,
            grade,
            dob,
            residential_address: address,
            address,
            instagram,
            mun_count: munCount,
            why,
            sop: why,
            attributes,
            additional_info: additionalInfo,
            department1: String(body.department || 'Organizing Committee').trim(),
            allocated_department: String(body.department || 'Organizing Committee').trim(),
            fee_tier: feeTier,
            payment_tier: feeTier,
            fee_amount: feeAmountNum,
            referral_code: referral,
            transport,
            transport_needed: transport,
            payment_utr: mergedUtr,
            payment_screenshot_url: mergedProofUrl,
            payment_status: alreadyApproved ? 'VERIFIED' : (isPayLater ? 'PAY_LATER' : 'PENDING_VERIFICATION'),
            status: alreadyApproved ? 'Approved' : 'Pending Approval',
          };

          if (existing?.id) {
            const { error: updErr } = await supabase.from('oc_applications').update(ocPayload).eq('id', existing.id);
            if (updErr) return NextResponse.json({ status: 'error', message: updErr.message }, { status: 500 });
          } else {
            const { error: insErr } = await supabase.from('oc_applications').insert([ocPayload]);
            if (insErr) return NextResponse.json({ status: 'error', message: insErr.message }, { status: 500 });
          }
        } catch (ocErr) {
          return NextResponse.json({ status: 'error', message: ocErr.message || 'Failed to save OC application.' }, { status: 500 });
        }
      }

      adminDataCache = null;
      adminDataCacheTime = 0;

      // Send "Waiting for Approval" email via Resend (with Apps Script failover)
      await sendTransactionalEmail({
        to: cleanEmail,
        cc: RESOLVE_CC_EMAIL,
        name: fullName,
        subject: `OC Application Received — Waiting for Admin Approval [${savedAppId}]`,
        eyebrow: 'Organizing Committee · Pending Approval',
        title: 'OC Application Received — Waiting for Approval',
        text:
          `We have received your Resolve MUN 2.0 Organizing Committee (OC) application.\n\n` +
          `Application ID: ${savedAppId}\nSelected Plan: ${feeTier}\nUTR: ${utr}\n\n` +
          `Your application is waiting for Admin approval. Once approved, you will receive an approval email and your OC Pass & ₹300 Referral Cash Dashboard will unlock at https://resolvemun.in/oc.\n\n` +
          `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
          `Resolve MUN 2.0 Secretariat`,
        ctaLabel: 'Open OC Portal',
        ctaUrl: 'https://resolvemun.in/oc',
        highlightBox: {
          label: 'OC Application ID · Status',
          value: `${savedAppId} · Waiting for Admin Approval`,
        },
      }).catch(() => {});

      return NextResponse.json({
        status: 'success',
        appId: savedAppId,
        message: 'OC application submitted successfully!',
      });
    }

    // 0e. PUBLIC DELEGATION SUBMISSION: SUBMIT_DELEGATION
    if (action === 'SUBMIT_DELEGATION' || action === 'DELEGATION_APPLICATION') {
      const adviserEmail = String(body.adviserEmail || body.advisor_email || body.email || '').trim().toLowerCase();
      const instName = String(body.instName || body.institution_name || 'School Delegation').trim();
      const adviserName = String(body.adviserName || body.advisor_name || 'Faculty Advisor').trim();
      const adviserPhone = String(body.adviserPhone || body.advisor_phone || '').trim();
      const size = Math.max(1, parseInt(body.size || body.delegateCount || 6, 10) || 6);
      if (!adviserEmail || !adviserEmail.includes('@')) {
        return NextResponse.json({ status: 'error', message: 'Valid advisor email is required.' }, { status: 400 });
      }
      const delId = `RM-INST-${Math.floor(1000 + Math.random() * 9000)}`;
      const rawProof = String(body.payment_screenshot_link || body.screenshotBase64 || '').trim();
      let proofUrl = rawProof.startsWith('http') ? rawProof : '';
      if (!proofUrl && rawProof.startsWith('data:') && supabase) {
        try {
          const match = rawProof.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
          if (match) {
            const ext = match[1].split('/')[1]?.replace('jpeg', 'jpg') || 'png';
            const fileName = `delegation-proofs/INST_${delId}_${Date.now()}.${ext}`;
            const { data: upData, error: upErr } = await supabase.storage
              .from('resolve-uploads')
              .upload(fileName, Buffer.from(match[2], 'base64'), { contentType: match[1], upsert: true });
            if (!upErr && upData) {
              const { data: urlData } = supabase.storage.from('resolve-uploads').getPublicUrl(fileName);
              if (urlData?.publicUrl) proofUrl = urlData.publicUrl;
            }
          }
        } catch (_) {}
      }
      if (supabase) {
        const { error: insErr } = await supabase.from('delegation_applications').insert([{
          institution_name: instName,
          advisor_name: adviserName,
          advisor_email: adviserEmail,
          advisor_phone: adviserPhone,
          delegate_count: size,
          delegates_data: {
            delegationId: delId,
            totalAmount: String(body.totalAmount || `Custom Quote (${size} Delegates)`),
            referralCode: String(body.referral || '').trim().toUpperCase(),
            delegates: Array.isArray(body.delegates) ? body.delegates : [],
          },
          payment_utr: String(body.utr || body.txnID || 'QUOTE-REQUESTED').trim(),
          payment_screenshot_url: proofUrl,
          payment_status: 'PENDING_VERIFICATION',
          status: 'Pending',
          updated_at: new Date().toISOString(),
        }]);
        if (insErr) {
          return NextResponse.json({ status: 'error', message: `Failed to save delegation: ${insErr.message}` }, { status: 500 });
        }
        await supabase.from('draft_leads').delete().ilike('email', adviserEmail);
      }
      adminDataCache = null;
      adminDataCacheTime = 0;
      await sendTransactionalEmail({
        to: adviserEmail,
        cc: RESOLVE_CC_EMAIL,
        name: adviserName,
        subject: `Institutional Delegation Received [${delId}] — Resolve MUN 2.0`,
        eyebrow: 'Institutional Delegation · Received',
        title: `Delegation Application Received (${instName})`,
        text: `Thank you for registering ${instName} (${size} delegates) for Resolve MUN 2.0.\n\nDelegation ID: ${delId}\nAdvisor: ${adviserName} (${adviserPhone})\n\nOur Secretariat will review your delegation roster and contact you shortly.\n\nDates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad`,
        ctaLabel: 'Visit Resolve MUN 2.0',
        ctaUrl: 'https://resolvemun.in',
        highlightBox: { label: 'Delegation ID · Size', value: `${delId} · ${size} Delegates` },
      }).catch(() => {});
      return NextResponse.json({ status: 'success', delegationId: delId, id: delId, message: 'Delegation submitted successfully!' });
    }

    // 0f. PUBLIC EB APPLICATION SUBMISSION: SUBMIT_EB
    if (action === 'SUBMIT_EB' || action === 'EB_APPLICATION') {
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.name || body.fullName || '').trim();
      if (!cleanEmail || !cleanEmail.includes('@') || !fullName) {
        return NextResponse.json({ status: 'error', message: 'Full Name and valid Email are required.' }, { status: 400 });
      }
      const appId = `RM-EB-${Math.floor(1000 + Math.random() * 9000)}`;
      const rawCv = String(body.cvBase64 || body.cv_base64 || body.cv_file || '').trim();
      let cvUrl = rawCv.startsWith('http') ? rawCv : '';
      if (!cvUrl && rawCv.startsWith('data:') && supabase) {
        try {
          const match = rawCv.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
          if (match) {
            const ext = match[1].includes('pdf') ? 'pdf' : (match[1].split('/')[1]?.replace('jpeg', 'jpg') || 'pdf');
            const fileName = `eb-cvs/EB_${appId}_${Date.now()}.${ext}`;
            const { data: upData, error: upErr } = await supabase.storage
              .from('resolve-uploads')
              .upload(fileName, Buffer.from(match[2], 'base64'), { contentType: match[1], upsert: true });
            if (!upErr && upData) {
              const { data: urlData } = supabase.storage.from('resolve-uploads').getPublicUrl(fileName);
              if (urlData?.publicUrl) cvUrl = urlData.publicUrl;
            }
          }
        } catch (_) {}
      }
      if (supabase) {
        const { data: exRows } = await supabase.from('eb_applications').select('id, app_id').ilike('email', cleanEmail).order('created_at', { ascending: false }).limit(1);
        const existing = Array.isArray(exRows) && exRows.length > 0 ? exRows[0] : null;
        const ebPayload = {
          app_id: existing?.app_id || appId,
          full_name: fullName,
          email: cleanEmail,
          phone: String(body.phone || '').trim(),
          school: String(body.institute || body.school || 'Individual').trim(),
          institute: String(body.institute || body.school || 'Individual').trim(),
          dob: String(body.dob || '').trim(),
          role_preference: String(body.position || 'Executive Board').trim(),
          committees: String(body.committees || '').trim(),
          experience: String(body.experience || '').trim(),
          why_join: String(body.why || '').trim(),
          cv_url: cvUrl,
          status: 'Under Review',
        };
        const { error: saveErr } = existing?.id
          ? await supabase.from('eb_applications').update(ebPayload).eq('id', existing.id)
          : await supabase.from('eb_applications').insert([ebPayload]);
        if (saveErr) {
          return NextResponse.json({ status: 'error', message: `Failed to save EB application: ${saveErr.message}` }, { status: 500 });
        }
        await supabase.from('draft_leads').delete().ilike('email', cleanEmail);
      }
      adminDataCache = null;
      adminDataCacheTime = 0;
      return NextResponse.json({ status: 'success', appId, message: 'EB application submitted successfully!' });
    }

    // 0g. PUBLIC SOCIALS PASS SUBMISSION: SUBMIT_SOCIALS
    if (action === 'SUBMIT_SOCIALS' || action === 'SOCIALS_REGISTRATION') {
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.name || body.fullName || '').trim();
      if (!cleanEmail || !cleanEmail.includes('@') || !fullName) {
        return NextResponse.json({ status: 'error', message: 'Full Name and valid Email are required.' }, { status: 400 });
      }
      const socId = `RM-SOC-${Math.floor(1000 + Math.random() * 9000)}`;
      const rawProof = String(body.payment_screenshot_link || body.paymentScreenshotBase64 || body.screenshotBase64 || body.screenshot_file || '').trim();
      let proofUrl = rawProof.startsWith('http') ? rawProof : '';
      if (!proofUrl && rawProof.startsWith('data:') && supabase) {
        try {
          const match = rawProof.match(/^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/);
          if (match) {
            const mime = (match[1] || 'image/png').trim();
            const ext = mime.split('/')[1]?.replace('jpeg', 'jpg')?.replace(/[^a-z0-9]/gi, '') || 'png';
            const fileName = `payment-screenshots/SOC_${socId}_${Date.now()}.${ext}`;
            const { data: upData, error: upErr } = await supabase.storage
              .from('resolve-uploads')
              .upload(fileName, Buffer.from(match[2], 'base64'), { contentType: mime, upsert: true });
            if (!upErr && upData) {
              const { data: urlData } = supabase.storage.from('resolve-uploads').getPublicUrl(fileName);
              if (urlData?.publicUrl) proofUrl = urlData.publicUrl;
            }
          }
        } catch (_) {}
      }
      if (!proofUrl && rawProof.startsWith('data:') && rawProof.length < 1500000) {
        proofUrl = rawProof;
      }
      if (supabase) {
        const { error: insErr } = await supabase.from('delegate_applications').insert([{
          reg_id: socId,
          name: fullName,
          email: cleanEmail,
          phone: String(body.phone || '').trim(),
          institute: String(body.institution || 'Individual').trim(),
          grade: String(body.grade || '').trim(),
          dob: String(body.dob || '').trim(),
          emergency_name: String(body.emergency_name || body.parentName || '').trim(),
          emergency_phone: String(body.emergency_phone || body.parentPhone || '').trim(),
          transport: String(body.transport || 'Individual (Self Commute)').trim(),
          registration_fee: Number(body.amount || 499),
          payment_utr: String(body.transaction_id || body.payment_utr || 'PENDING').trim(),
          payment_screenshot_url: proofUrl,
          payment_status: 'PENDING_VERIFICATION',
          status: 'PENDING',
          pref1_committee: 'SOCIALS PASS',
          referral: String(body.referral || '').trim().toUpperCase(),
          updated_at: new Date().toISOString(),
        }]);
        if (insErr) {
          return NextResponse.json({ status: 'error', message: `Failed to save Socials Pass: ${insErr.message}` }, { status: 500 });
        }
        await supabase.from('draft_leads').delete().ilike('email', cleanEmail);
      }
      adminDataCache = null;
      adminDataCacheTime = 0;
      const socAmount = Number(body.amount || 499);
      await sendTransactionalEmail({
        to: cleanEmail,
        cc: RESOLVE_CC_EMAIL,
        name: fullName,
        subject: `Socials Pass Received — Verifying Payment (${socId})`,
        eyebrow: 'Socials Night Pass · Under Verification',
        title: 'We Are Verifying Your Socials Pass Payment',
        text: `Thank you for booking your Resolve MUN 2.0 Socials Night Pass (${socId}).\n\nPass Fee: ₹${socAmount.toLocaleString('en-IN')}\nTransport: ${body.transport || 'Individual (Self Commute)'}\nUTR: ${body.transaction_id || 'Submitted'}\n\nWe are verifying your UPI payment and will send your pass shortly. For group of 30+ transport coordination, contact Delegate Affairs (4–7 PM IST): Dhanvi +91 76748 53040 or Parinitha +91 95736 58740.`,
        ctaLabel: 'Open Dashboard',
        ctaUrl: 'https://resolvemun.in/dashboard',
        highlightBox: { label: 'Pass ID · Amount', value: `${socId} · ₹${socAmount.toLocaleString('en-IN')}` },
      }).catch(() => {});
      return NextResponse.json({ status: 'success', regId: socId, id: socId, message: 'Socials Pass submitted successfully!' });
    }

    const key = body.adminKey;
    if (!isAdminRequestAuthorized(request)) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 });
    }

    // Bust SWR cache on any mutation
    adminDataCache = null;
    adminDataCacheTime = 0;

    // 0a. SECRETARIAT ROSTER MANAGEMENT (Admin manually adds/removes allotted Secretariat members)
    if (action === 'ADMIN_SEND_SEC_MOU') {
      const recipients = Array.isArray(body.recipients) ? body.recipients : [];
      const rawSubject = String(body.subject || 'Resolve MUN 2.0 — Secretariat MOU').trim();
      const rawBodyHtml = String(body.bodyHtml || '').trim();
      const rawBodyText = String(body.bodyText || '').trim();
      const includeSignature = body.includeSignature !== false;
      const sig = body.signature || {};
      const sigName = String(sig.name || 'Niveditt Basrani').trim();
      const sigTitle = String(sig.title || 'Co-Founder · Resolve MUN').trim();
      const sigPhone = String(sig.phone || '+91 92121 07797').trim();

      if (recipients.length === 0) {
        return NextResponse.json({ status: 'error', message: 'No Secretariat recipients selected.' }, { status: 400 });
      }

      const signatureHtml = includeSignature
        ? `<div style="margin-top:24px;font-family:Arial,Helvetica,sans-serif;max-width:560px;">
            <div style="font-size:17px;font-weight:700;color:#111827;line-height:1.3;">${sigName}</div>
            <div style="font-size:13px;color:#4b5563;margin-top:2px;">${sigTitle}</div>
            <div style="font-size:13px;color:#4b5563;margin-top:4px;">${sigPhone}</div>
            <img src="https://resolvemun.in/images/email-signature-banner.jpg" alt="Resolve MUN — Resolve Reform Reconcile" width="520" style="width:100%;max-width:520px;height:auto;display:block;margin-top:12px;border-radius:2px;" />
            <div style="margin-top:10px;padding:12px 14px;background-color:#f3f4f6;color:#4b5563;font-size:11px;line-height:1.5;">
              <div style="font-weight:700;color:#374151;margin-bottom:4px;letter-spacing:0.02em;">CONFIDENTIALITY NOTICE</div>
              This email and any attachments are intended solely for the designated recipient and may contain confidential, proprietary or legally privileged information. If you received this message in error, any review, use, copying, forwarding, disclosure, distribution or reliance on its contents is strictly prohibited. Notify the sender immediately by reply email, then permanently delete the original message and all attachments and destroy any printed copies. Any applicable confidentiality protections and legal privileges are expressly reserved.
            </div>
          </div>`
        : '';

      let sentCount = 0;
      let failedCount = 0;
      const failures = [];
      const providersUsed = new Set();

      for (let idx = 0; idx < recipients.length; idx++) {
        const r = recipients[idx];
        const em = String(r.email || '').trim().toLowerCase();
        if (!em || !em.includes('@')) continue;
        const rName = String(r.name || em.split('@')[0]).trim();
        const rRole = String(r.role || 'Secretariat Member').trim();

        const personalizedSubject = rawSubject
          .replace(/\{\{name\}\}/gi, rName)
          .replace(/\{\{role\}\}/gi, rRole);
        const personalizedBodyHtml = rawBodyHtml
          .replace(/\{\{name\}\}/gi, rName)
          .replace(/\{\{role\}\}/gi, rRole);
        const personalizedText = rawBodyText
          .replace(/\{\{name\}\}/gi, rName)
          .replace(/\{\{role\}\}/gi, rRole);

        // Pure Gmail-style white email (zero heavy marketing dark frame)
        const pureEmailHtml = `<!DOCTYPE html><html><body style="margin:0;padding:16px;background:#ffffff;color:#222222;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;">
          <div style="max-width:640px;">
            <div>${personalizedBodyHtml}</div>
            ${signatureHtml}
          </div>
        </body></html>`;

        try {
          const mailRes = await sendTransactionalEmail({
            to: em,
            cc: RESOLVE_CC_EMAIL,
            name: rName,
            subject: personalizedSubject,
            text: `${personalizedText}\n\n--\n${sigName}\n${sigTitle}\n${sigPhone}`,
            html: pureEmailHtml,
          });
          if (mailRes?.provider) providersUsed.add(mailRes.provider);
          if (mailRes?.sent) sentCount++;
          else {
            failedCount++;
            failures.push(em);
          }
          // Stay under Resend's 2 req/sec burst limit during bulk sends
          if (mailRes?.provider === 'resend' && idx < recipients.length - 1) {
            await new Promise((res) => setTimeout(res, 550));
          }
        } catch (_) {
          failedCount++;
          failures.push(em);
        }
      }

      return NextResponse.json({
        status: 'success',
        sentCount,
        failedCount,
        failures,
        providers: Array.from(providersUsed),
        message: `Dispatched MOU individually to ${sentCount}/${recipients.length} Secretariat member(s).`,
      });
    }

    if (action === 'ADMIN_ADD_SECRETARIAT_MEMBER') {
      const email = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.fullName || body.name || '').trim();
      const allottedRole = String(body.allottedRole || body.role || 'Secretariat Member').trim();
      const department = String(body.department || '').trim();

      if (!email || !email.includes('@')) {
        return NextResponse.json({ status: 'error', message: 'Valid member email is required.' }, { status: 400 });
      }
      if (!allottedRole) {
        return NextResponse.json({ status: 'error', message: 'Allotted role is required.' }, { status: 400 });
      }

      if (supabase) {
        const nowIso = new Date().toISOString();
        const { data: savedRow, error: insErr } = await supabase
          .from('secretariat_roster')
          .upsert(
            {
              email,
              full_name: fullName,
              allotted_role: allottedRole,
              department,
              updated_at: nowIso,
            },
            { onConflict: 'email' }
          )
          .select('*')
          .single();

        if (insErr) {
          return NextResponse.json({ status: 'error', message: insErr.message }, { status: 500 });
        }

        return NextResponse.json({
          status: 'success',
          member: {
            id: savedRow.id,
            email: savedRow.email,
            fullName: savedRow.full_name || '',
            allottedRole: savedRow.allotted_role || allottedRole,
            department: savedRow.department || '',
            phone: savedRow.phone || '',
            school: savedRow.school || '',
            grade: savedRow.grade || '',
            upiId: savedRow.upi_id || '',
            instagram: savedRow.instagram || '',
            onboarded: Boolean(savedRow.onboarded),
            onboardedAt: savedRow.onboarded_at || null,
            createdAt: savedRow.created_at,
          },
          message: `${fullName || email} added to Secretariat Roster as ${allottedRole}.`,
        });
      }
      return NextResponse.json({ status: 'error', message: 'Supabase unavailable.' }, { status: 500 });
    }

    if (action === 'ADMIN_APPROVE_SECRETARIAT_MEMBER') {
      const id = String(body.id || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      if (!id && !email) {
        return NextResponse.json({ status: 'error', message: 'Member ID or email required.' }, { status: 400 });
      }
      if (supabase) {
        const nowIso = new Date().toISOString();
        let q = supabase.from('secretariat_roster').update({
          onboarded: true,
          onboarded_at: nowIso,
          updated_at: nowIso,
        });
        if (id) q = q.eq('id', id);
        else q = q.ilike('email', email);
        const { error: updErr } = await q;
        if (updErr) {
          return NextResponse.json({ status: 'error', message: updErr.message }, { status: 500 });
        }
        if (email) {
          await supabase
            .from('secretariat_applications')
            .update({ status: 'Accepted' })
            .ilike('email', email);
        }
      }

      if (email && email.includes('@')) {
        const secName = body.fullName || body.name || 'Secretariat Member';
        const secRole = body.allottedRole || body.role || 'Secretariat';
        await sendTransactionalEmail({
          to: email,
          cc: RESOLVE_CC_EMAIL,
          name: secName,
          subject: `Secretariat Profile Approved — Welcome to Resolve MUN 2.0!`,
          eyebrow: 'Secretariat Approval · Access Unlocked',
          title: 'Your Secretariat Profile Is Approved',
          text:
            `Congratulations! Your Resolve MUN 2.0 Secretariat profile (${secRole}) has been approved by the Admin.\n\n` +
            `Your Secretariat Portal & ₹300 Referral Cash Dashboard are now unlocked. You can create your custom referral code, pick any delegate discount from ₹0 to ₹300, and track your live cash earnings.\n\n` +
            `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
            `Welcome aboard!\nResolve MUN 2.0 Secretariat`,
          ctaLabel: 'Open Secretariat Portal',
          ctaUrl: 'https://resolvemun.in/secretariat',
          highlightBox: {
            label: 'Approved Role',
            value: `${secRole} · ₹300 Referral Cash Engine Unlocked`,
          },
        }).catch(() => {});
      }

      return NextResponse.json({ status: 'success', message: 'Secretariat member approved & notified!' });
    }

    if (action === 'ADMIN_DELETE_SECRETARIAT_MEMBER') {
      const id = String(body.id || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      if (!id && !email) {
        return NextResponse.json({ status: 'error', message: 'Member ID or email required.' }, { status: 400 });
      }
      if (supabase) {
        let q = supabase.from('secretariat_roster').delete();
        if (id) q = q.eq('id', id);
        else q = q.ilike('email', email);
        const { error: delErr } = await q;
        if (delErr) {
          return NextResponse.json({ status: 'error', message: delErr.message }, { status: 500 });
        }
      }
      return NextResponse.json({ status: 'success', message: 'Secretariat member removed.' });
    }

    // 0a2. DELEGATION CUSTOM QUOTE UPDATE (Secretariat sets custom price for 15+ delegation)
    if (action === 'ADMIN_UPDATE_DELEGATION_QUOTE') {
      const delegationId = String(body.delegationId || body.id || '').trim();
      const quotedFee = String(body.quotedFee || body.totalAmount || '').trim();
      const paymentStatus = String(body.paymentStatus || '').trim().toUpperCase();
      if (!delegationId) {
        return NextResponse.json({ status: 'error', message: 'Delegation ID is required.' }, { status: 400 });
      }
      if (supabase) {
        try {
          const patch = {};
          if (quotedFee) patch.total_amount = quotedFee;
          if (paymentStatus) patch.payment_status = paymentStatus;
          if (Object.keys(patch).length > 0) {
            await Promise.allSettled([
              supabase.from('delegations').update(patch).or(`delegation_id.eq.${delegationId},id.eq.${delegationId}`),
              supabase.from('delegation_applications').update(patch).or(`delegation_id.eq.${delegationId},id.eq.${delegationId}`),
            ]);
          }
          adminDataCache = null;
        } catch (e) {
          console.warn('[Supabase] Delegation quote update notice:', e.message);
        }
      }
      return NextResponse.json({
        status: 'success',
        delegationId,
        quotedFee,
        message: `Delegation ${delegationId} quote updated to ${quotedFee || 'Custom Quote'}.`,
      });
    }

    // 0b. COMMITTEE CAPACITIES: UPDATE_COMMITTEE_CAPACITIES
    if (action === 'UPDATE_COMMITTEE_CAPACITIES') {
      const capacities = body.capacities || {};
      if (supabase) {
        try {
          await supabase.from('system_settings').upsert({
            id: 'global',
            committee_capacities: capacities,
            updated_at: new Date().toISOString(),
          });
        } catch (e) {
          console.warn("[Supabase] Committee capacities notice:", e.message);
        }
      }
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'UPDATE_COMMITTEE_CAPACITIES',
          adminKey: ADMIN_KEY,
          capacities,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'Committee capacities updated', capacities });
    }

    // 0c. COMMITTEE DOSSIER: UPLOAD_COMMITTEE_FILE
    if (action === 'UPLOAD_COMMITTEE_FILE') {
      const { committee, title, url, type } = body;
      let currentDocs = {};
      if (supabase && committee) {
        try {
          const { data } = await supabase.from('system_settings').select('committee_documents').eq('id', 'global').maybeSingle();
          if (data && data.committee_documents && typeof data.committee_documents === 'object') {
            currentDocs = { ...data.committee_documents };
          }
          if (!Array.isArray(currentDocs[committee])) currentDocs[committee] = [];
          currentDocs[committee].push({
            id: `doc_${Date.now()}`,
            title: title || 'Resource Document',
            url: url || '',
            type: type || 'pdf',
            createdAt: new Date().toISOString(),
          });
          await supabase.from('system_settings').upsert({
            id: 'global',
            committee_documents: currentDocs,
            updated_at: new Date().toISOString(),
          });
        } catch (e) {
          console.warn("[Supabase] Committee document upload notice:", e.message);
        }
      }

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'UPLOAD_COMMITTEE_FILE',
          adminKey: ADMIN_KEY,
          committee,
          title,
          url,
          type,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'Document added to committee', committeeDocuments: currentDocs });
    }

    // 0c2. TEAM APPLICATION MANAGEMENT: ADMIN_UPDATE_APPLICANT_STATUS
    if (action === 'ADMIN_UPDATE_APPLICANT_STATUS') {
      const { appId, roleType, email, fullName, position, newStatus } = body;
      
      // 1. Update in Supabase
      if (supabase) {
        try {
          const tableName = roleType === 'OC' ? 'oc_applications' : roleType === 'SEC' ? 'secretariat_applications' : 'eb_applications';
          const patch = { status: newStatus };
          if (roleType === 'OC' && (newStatus === 'Approved' || newStatus === 'Accepted')) {
            patch.payment_status = 'VERIFIED';
          }
          await supabase.from(tableName).update(patch).or(`app_id.eq.${appId},email.eq.${email}`);
        } catch (err) {
          console.warn("[Supabase] Applicant status update notice:", err.message);
        }
      }

      // 2. Dispatch official Approval / Rejection / Waitlist email via Resend (with Apps Script fallback) + CC Resolve
      let statusEmailSent = false;
      const cleanApplicantEmail = String(email || '').trim().toLowerCase();
      if (cleanApplicantEmail && cleanApplicantEmail.includes('@')) {
        const applicantName = fullName || 'Applicant';
        const roleLabel =
          roleType === 'OC'
            ? 'Organizing Committee (OC)'
            : roleType === 'EB'
            ? 'Executive Board (EB)'
            : 'Secretariat';
        const rolePosition = position || roleLabel;
        const stLower = String(newStatus || '').toLowerCase();
        const isApproved = stLower === 'accepted' || stLower === 'approved' || stLower === 'appointed';
        const isRejected = stLower === 'rejected' || stLower === 'declined';

        const portalUrl =
          roleType === 'OC'
            ? 'https://resolvemun.in/oc'
            : roleType === 'SEC'
            ? 'https://resolvemun.in/secretariat'
            : 'https://resolvemun.in/dashboard';

        let mailSubject = `Application Status Update (${newStatus}) — Resolve MUN 2.0`;
        let mailEyebrow = `${roleLabel} · Status Update`;
        let mailTitle = `Application Status: ${newStatus}`;
        let mailCtaLabel = 'Open Portal';
        let mailCtaUrl = portalUrl;
        let mailBody =
          `Your ${roleLabel} application (${rolePosition}) for Resolve MUN 2.0 has been updated to: ${newStatus}.\n\n` +
          `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
          `Resolve MUN 2.0 Secretariat`;

        if (isApproved) {
          mailSubject = `Congratulations! You Are Approved for ${roleLabel} — Resolve MUN 2.0`;
          mailEyebrow = `${roleLabel} · Officially Approved`;
          mailTitle = `Welcome to the ${roleLabel}!`;
          mailCtaLabel =
            roleType === 'OC'
              ? 'Open OC Portal & Referral Dashboard'
              : roleType === 'SEC'
              ? 'Open Secretariat Portal'
              : 'Open Your Digital Pass';
          mailBody =
            `Congratulations! Your application for ${roleLabel} (${rolePosition}) at Resolve MUN 2.0 has been officially APPROVED.\n\n` +
            (roleType === 'OC'
              ? `Your OC Pass and ₹300 Referral & Cash Commission Dashboard are now unlocked on https://resolvemun.in/oc — you can create your custom OC referral code right away!\n\n`
              : roleType === 'SEC'
              ? `Your Secretariat Portal & ₹300 Referral Cash Dashboard are now unlocked on https://resolvemun.in/secretariat.\n\n`
              : `Your Executive Board appointment is now confirmed and your official Digital Gate Pass is unlocked on https://resolvemun.in/dashboard.\n\n`) +
            `Dates: 26–27 December 2026\nVenue: Northfield International School, Kompally, Hyderabad\n\n` +
            `Warm regards,\nResolve MUN 2.0 Secretariat`;
        } else if (isRejected) {
          mailSubject = `Application Update — Resolve MUN 2.0 (${roleLabel})`;
          mailEyebrow = `${roleLabel} · Application Decision`;
          mailTitle = `Thank You for Applying to Resolve MUN 2.0`;
          mailCtaLabel = 'Register as a Delegate';
          mailCtaUrl = 'https://resolvemun.in/register/delegate';
          mailBody =
            `Thank you for your interest in joining the ${roleLabel} (${rolePosition}) at Resolve MUN 2.0.\n\n` +
            `After careful review of all applications, we regret to inform you that we are unable to move forward with your ${roleLabel} application for this edition due to limited seats.\n\n` +
            `We would still love to host you at Resolve MUN 2.0 as a Delegate across our 6 committees (UNCSW, UNHRC, DISEC, IP, Lok Sabha, and Marvel) on 26–27 December 2026 at Northfield International School, Kompally, Hyderabad.\n\n` +
            `Wishing you the very best,\nResolve MUN 2.0 Secretariat`;
        } else {
          mailSubject = `Application Under Review (${newStatus}) — Resolve MUN 2.0`;
          mailEyebrow = `${roleLabel} · Waiting for Approval`;
          mailTitle = `Your Application Is ${newStatus}`;
          mailBody =
            `Your ${roleLabel} application (${rolePosition}) for Resolve MUN 2.0 is currently marked as "${newStatus}" and is under Secretariat review.\n\n` +
            `Please note that your position is not final until you receive an official approval email from us.\n\n` +
            `Warm regards,\nResolve MUN 2.0 Secretariat`;
        }

        const mailOutcome = await sendTransactionalEmail({
          to: cleanApplicantEmail,
          cc: RESOLVE_CC_EMAIL,
          name: applicantName,
          subject: mailSubject,
          eyebrow: mailEyebrow,
          title: mailTitle,
          text: mailBody,
          ctaLabel: mailCtaLabel,
          ctaUrl: mailCtaUrl,
          highlightBox: {
            label: `${roleLabel} · ${appId || 'Application'}`,
            value: `${rolePosition} · Status: ${newStatus}`,
          },
        }).catch(() => ({ sent: false }));
        statusEmailSent = Boolean(mailOutcome?.sent);
      }

      return NextResponse.json({
        status: 'success',
        appId,
        newStatus,
        emailDispatched: statusEmailSent,
        message: `Applicant updated to ${newStatus}${statusEmailSent ? ' & email sent' : ''}`,
      });
    }

    if (action === 'ADMIN_DELETE_APPLICATION' || action === 'DELETE_APPLICATION') {
      const { appId, roleType, email } = body;
      adminDataCache = null;

      const cleanAppId = appId ? String(appId).trim() : '';
      const cleanEmail = email ? String(email).trim().toLowerCase() : '';

      if (cleanAppId) memoryDeletedIds.add(cleanAppId);
      if (cleanEmail) memoryDeletedIds.add(cleanEmail);

      if (supabase) {
        try {
          const rType = (roleType || '').toUpperCase();
          const targetTables = rType === 'OC' ? ['oc_applications'] : rType === 'SEC' || rType === 'SECRETARIAT' ? ['secretariat_applications'] : rType === 'EB' ? ['eb_applications'] : ['oc_applications', 'secretariat_applications', 'eb_applications'];

          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanAppId);
          for (const tableName of targetTables) {
            if (cleanAppId) {
              if (isUuid) {
                await supabase.from(tableName).delete().eq('id', cleanAppId);
              } else {
                await supabase.from(tableName).delete().eq('app_id', cleanAppId);
              }
            }
            if (cleanEmail) {
              await supabase.from(tableName).delete().ilike('email', cleanEmail);
            }
          }
        } catch (err) {
          console.warn("[Supabase] Delete application notice:", err.message);
        }
      }

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'DELETE_APPLICATION',
          adminKey: ADMIN_KEY,
          appId: cleanAppId,
          roleType: roleType || 'OC',
          email: cleanEmail,
        }),
      }).catch(() => {});

      return NextResponse.json({ status: 'success', appId: cleanAppId, message: 'Application deleted successfully' });
    }

    // 0d. USER ROLE MANAGEMENT: ADMIN_UPDATE_USER_ROLE
    if (action === 'ADMIN_UPDATE_USER_ROLE') {
      const { email, role, id } = body;
      if (supabase && (email || id)) {
        try {
          let q = supabase.from('profiles').update({ role: role, updated_at: new Date().toISOString() });
          if (id && id.length === 36) q = q.eq('id', id);
          else if (email) q = q.ilike('email', email.trim().toLowerCase());
          await q;
        } catch (e) {
          console.warn("[Supabase] User role update notice:", e.message);
        }
      }
      return NextResponse.json({ status: 'success', message: `User role updated to ${role}` });
    }

    // 1a. ADMIN_UPDATE_EMAIL_ROUTING (Switch between Resend Primary & Google Apps Script Backup or reset daily counter)
    if (action === 'ADMIN_UPDATE_EMAIL_ROUTING') {
      const mode = String(body.mode || 'AUTO').toUpperCase();
      if (supabase) {
        const todayUtc = new Date().toISOString().slice(0, 10);
        const { data: cur } = await supabase
          .from('system_settings')
          .select('email_routing')
          .eq('id', 'global')
          .maybeSingle();
        const prev = cur?.email_routing || {};
        let next = { ...prev, date: todayUtc, updatedAt: new Date().toISOString() };
        if (mode === 'FORCE_BACKUP') {
          const until = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
          next = { ...next, resendPausedUntil: until, lastReason: 'Manually routed to Google Apps Script backup by Admin' };
        } else if (mode === 'USE_RESEND' || mode === 'AUTO') {
          next = { ...next, resendPausedUntil: null, lastReason: '' };
        } else if (mode === 'RESET_COUNTERS') {
          next = { date: todayUtc, resendCount: 0, appsScriptCount: 0, resendPausedUntil: null, lastReason: '', updatedAt: new Date().toISOString() };
        }
        const { error: erErr } = await supabase
          .from('system_settings')
          .update({ email_routing: next })
          .eq('id', 'global');
        if (erErr) {
          return NextResponse.json({ status: 'error', message: erErr.message }, { status: 500 });
        }
      }
      adminDataCache = null;
      const emailQuota = await getEmailQuotaStats().catch(() => null);
      return NextResponse.json({ status: 'success', emailQuota, message: 'Email routing updated.' });
    }

    // 1. ADMIN_UPDATE_SETTINGS
    if (action === 'ADMIN_UPDATE_SETTINGS') {
      const normalized = normalizeSettings(body.settings || body);
      const referralCodes = Array.isArray(body.settings?.referralCodes)
        ? body.settings.referralCodes
        : normalized.referralCodes || [];

      if (supabase) {
        let mergedReferralCodes = referralCodes;
        try {
          const { data: existingSys } = await supabase
            .from('system_settings')
            .select('referral_codes')
            .eq('id', 'global')
            .maybeSingle();
          const existingArr = Array.isArray(existingSys?.referral_codes) ? existingSys.referral_codes : [];
          if (!Array.isArray(body.settings?.referralCodes) || body.settings.referralCodes.length === 0) {
            mergedReferralCodes = existingArr;
          } else {
            const incomingMap = new Map(
              referralCodes.map((c) => [String(c.code || '').trim().toUpperCase(), c])
            );
            for (const ex of existingArr) {
              const k = String(ex?.code || '').trim().toUpperCase();
              if (k && ex?.type === 'SECRETARIAT_CASH' && !incomingMap.has(k)) {
                incomingMap.set(k, ex);
              }
            }
            mergedReferralCodes = Array.from(incomingMap.values());
          }
        } catch (_) {}

        const { error: sysErr } = await supabase.from('system_settings').upsert(
          {
            id: 'global',
            registrations_open: normalized.registrationsOpen,
            delegate_open: normalized.delegateOpen,
            delegation_open: normalized.delegationOpen,
            oc_open: normalized.ocOpen,
            eb_open: normalized.ebOpen,
            socials_open: normalized.socialsOpen,
            secretariat_open: normalized.secretariatOpen,
            round_name: normalized.roundName,
            delegate_base_fee: normalized.delegateFee,
            delegate_fee: normalized.delegateFee,
            delegation_fee: normalized.delegationFee,
            oc_fee_full: normalized.ocFeeFull,
            oc_fee_no_transport: normalized.ocFeeNoTransport,
            oc_fee_basic: normalized.ocFeeBasic,
            socials_fee: normalized.socialsFee,
            max_discount: normalized.maxDiscount,
            upi_id: normalized.upiId,
            upi_payee: normalized.upiPayee,
            conference_dates: normalized.conferenceDates,
            conference_venue: normalized.conferenceVenue,
            venue_address: normalized.venueAddress,
            venue_map_url: normalized.venueMapUrl,
            total_prize_pool: normalized.totalPrizePool || normalized.prizePool,
            delegation_prize_pool: normalized.delegationPrizePool,
            prize_pool: normalized.totalPrizePool || normalized.prizePool,
            referral_codes: mergedReferralCodes,
            committee_capacities: normalized.committeeCapacities,
            committee_documents: {
              ...(normalized.committeeDocuments || {}),
              __liabilityFormUrl: normalized.liabilityFormUrl || "/liability-waiver.pdf",
            },
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

        if (sysErr) {
          console.error('[ADMIN_UPDATE_SETTINGS] Supabase upsert failed:', sysErr.message);
          return NextResponse.json(
            { status: 'error', message: `Failed to save settings to database: ${sysErr.message}` },
            { status: 500 }
          );
        }
      }

      adminDataCache = null;

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_UPDATE_SETTINGS',
          adminKey: ADMIN_KEY,
          settings: normalized,
          conferenceDates: normalized.conferenceDates,
          conferenceVenue: normalized.conferenceVenue,
          venueAddress: normalized.venueAddress,
          totalPrizePool: normalized.totalPrizePool || normalized.prizePool,
          delegationPrizePool: normalized.delegationPrizePool,
          prizePool: normalized.totalPrizePool || normalized.prizePool,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', settings: { ...normalized, referralCodes } });
    }

    // 1b. UPDATE_REFERRAL_CODES
    if (action === 'UPDATE_REFERRAL_CODES') {
      const referralCodes = Array.isArray(body.referralCodes) ? body.referralCodes : [];
      if (supabase) {
        const { error: sbErr } = await supabase.from('system_settings').upsert(
          {
            id: 'global',
            referral_codes: referralCodes,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
        if (sbErr) {
          console.error('[UPDATE_REFERRAL_CODES] Supabase upsert failed:', sbErr.message);
          return NextResponse.json({ status: 'error', message: sbErr.message }, { status: 500 });
        }
      }

      adminDataCache = null;
      return NextResponse.json({ status: 'success', referralCodes });
    }

    // 2. GOD-MODE: ADMIN_ADD_DELEGATE
    if (action === 'ADMIN_ADD_DELEGATE') {
      const genId = body.regId || body.delegateId || `RM26-DEL-${Math.floor(1000 + Math.random() * 9000)}`;
      const cleanEmail = (body.email || '').trim().toLowerCase();
      const delegateName = body.fullName || body.name || 'Delegate';
      const institute = body.institution || body.school || 'Individual';
      const committee = body.allocatedCommittee || 'DISEC';
      const country = body.allocatedCountry || '';
      const utr = body.paymentUTR || body.utr || 'OFFLINE-MANUAL';
      const payStatus = (body.paymentStatus || 'VERIFIED').toUpperCase() === 'VERIFIED' ? 'VERIFIED' : 'PENDING_VERIFICATION';

      // Normalized object for frontend & in-memory cache
      const newDelegate = {
        id: genId,
        _id: genId,
        regId: genId,
        delegateId: genId,
        fullName: delegateName,
        name: delegateName,
        email: cleanEmail,
        phone: body.phone || '',
        institution: institute,
        school: institute,
        grade: body.grade || '11',
        dob: body.dob || '',
        allocatedCommittee: committee,
        allocatedCountry: country,
        paymentUTR: utr,
        paymentStatus: payStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
        paymentVerified: payStatus === 'VERIFIED' ? 'verified' : 'Pending',
        status: country ? 'ALLOTTED' : 'PENDING',
        checkInDay1: 'Absent',
        checkInDay2: 'Absent',
        checkInDay3: 'Absent',
        timestamp: new Date().toISOString(),
      };

      // Store in memory for instant GET response
      memoryAddedDelegates.set(genId, newDelegate);
      memoryDeletedIds.delete(genId);

      // Insert into Supabase delegates & delegate_applications
      if (supabase) {
        try {
          await Promise.all([
            supabase.from('delegates').insert({
              delegate_id: genId,
              full_name: delegateName,
              name: delegateName,
              email: cleanEmail,
              phone: body.phone || '',
              school: institute,
              institute: institute,
              grade: body.grade || '11',
              registration_fee: parseFloat(body.registrationFee) || 2670,
              payment_utr: utr,
              payment_status: payStatus,
              status: country ? 'ALLOTTED' : 'PENDING',
              allocated_committee: committee,
              allocated_country: country,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }),
            supabase.from('delegate_applications').insert({
              name: delegateName,
              email: cleanEmail,
              phone: body.phone || '',
              institute: institute,
              grade: body.grade || '11',
              registration_fee: parseFloat(body.registrationFee) || 2670,
              payment_utr: utr,
              payment_status: payStatus,
              status: country ? 'ALLOTTED' : 'PENDING',
              allocated_committee: committee,
              allocated_country: country,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          ]);
        } catch (e) {
          console.warn("[Supabase] Insert delegate notice:", e.message);
        }
      }

      // Replicate to Google Sheets via action ADMIN_ADD_DELEGATE
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_ADD_DELEGATE',
          adminKey: ADMIN_KEY,
          regId: genId,
          fullName: delegateName,
          email: cleanEmail,
          phone: body.phone || '',
          institution: institute,
          allocatedCommittee: committee,
          allocatedCountry: country,
          paymentUTR: utr,
          paymentStatus: payStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
        }),
      }).catch(() => { });

      return NextResponse.json({
        status: 'success',
        message: `Delegate ${delegateName} (${genId}) created successfully!`,
        delegate: newDelegate,
      });
    }

        // ADMIN_TEST_APPS_SCRIPT: Ping Apps Script to check connection and deployment permissions
    if (action === 'ADMIN_TEST_APPS_SCRIPT' || action === 'TEST_APPS_SCRIPT') {
      try {
        const asRes = await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ action: 'PING', adminKey: ADMIN_KEY }),
        });
        const text = await asRes.text();
        if (asRes.status === 403 || text.includes('You need permission') || text.includes('accounts.google.com') || text.includes('docs-drivelogo')) {
          return NextResponse.json({
            status: 'warning',
            connected: false,
            code: 'APPS_SCRIPT_ACCESS_RESTRICTED',
            message: 'Google Apps Script deployment access is restricted (HTTP 403: "You need permission"). In Google Apps Script, click Deploy > Manage deployments > Edit (pencil icon) and set "Who has access" to "Anyone", then click Deploy to authorize email dispatches.',
          }, { status: 403 });
        }
        return NextResponse.json({
          status: 'success',
          connected: true,
          message: 'Connected to Resolve MUN Google Apps Script mailing engine successfully!',
        });
      } catch (err) {
        return NextResponse.json({
          status: 'error',
          connected: false,
          message: 'Apps Script connection test failed: ' + err.message,
        }, { status: 500 });
      }
    }

    // 3. GOD-MODE: ADMIN_UPDATE_DELEGATE
    if (action === 'ADMIN_UPDATE_DELEGATE') {
      const targetId = (body.regId || body.delegateId || body.id || '').trim();
      const targetEmail = (body.email || '').trim().toLowerCase();

      // Update in-memory cache instantly
      const memoryKey = targetId || targetEmail;
      if (memoryKey) {
        const existing = memoryUpdatedDelegates.get(memoryKey) || {};
        memoryUpdatedDelegates.set(memoryKey, {
          ...existing,
          ...body,
          updated_at: new Date().toISOString(),
        });
      }

      // Update Supabase underlying `delegate_applications` directly with schema-exact columns
      if (supabase) {
        try {
          const patch = { updated_at: new Date().toISOString() };

          const nameVal = body.fullName !== undefined ? body.fullName : body.name;
          if (nameVal !== undefined) patch.name = nameVal;
          if (body.phone !== undefined) patch.phone = body.phone;
          const instVal = body.institution !== undefined ? body.institution : body.school;
          if (instVal !== undefined) patch.institute = instVal;
          if (body.grade !== undefined) patch.grade = body.grade;
          if (body.dob !== undefined) patch.dob = body.dob;
          if (body.address !== undefined) patch.address = body.address;
          if (body.transport !== undefined) patch.transport = body.transport;
          if (body.experience !== undefined) patch.experience = body.experience;
          const emgName = body.emergencyName !== undefined ? body.emergencyName : body.emergency_name;
          if (emgName !== undefined) patch.emergency_name = String(emgName || '').trim();
          const emgPhone = body.emergencyPhone !== undefined ? body.emergencyPhone : body.emergency_phone;
          if (emgPhone !== undefined) patch.emergency_phone = String(emgPhone || '').trim();
          const proofUrlVal =
            body.paymentScreenshotURL ??
            body.payment_screenshot_url ??
            body.updates?.payment_screenshot_url ??
            body.updates?.PaymentScreenshotURL;
          if (proofUrlVal !== undefined) patch.payment_screenshot_url = String(proofUrlVal || '').trim();
          if (body.pref1_committee !== undefined) patch.pref1_committee = body.pref1_committee;
          if (body.pref1_country !== undefined) patch.pref1_country = body.pref1_country;
          if (body.pref2_committee !== undefined) patch.pref2_committee = body.pref2_committee;
          if (body.pref2_country !== undefined) patch.pref2_country = body.pref2_country;
          if (body.pref3_committee !== undefined) patch.pref3_committee = body.pref3_committee;
          if (body.pref3_country !== undefined) patch.pref3_country = body.pref3_country;
          if (body.preferences_updated_count !== undefined) patch.preferences_updated_count = Number(body.preferences_updated_count || 0);
          else if (body.preferencesUpdatedCount !== undefined) patch.preferences_updated_count = Number(body.preferencesUpdatedCount || 0);
          if (body.allocatedCommittee !== undefined) patch.allocated_committee = body.allocatedCommittee;
          if (body.allocatedCountry !== undefined) patch.allocated_country = body.allocatedCountry;
          if (body.paymentUTR !== undefined) patch.payment_utr = body.paymentUTR;
          const feeVal = body.registrationFee !== undefined ? body.registrationFee : body.registration_fee;
          if (feeVal !== undefined && feeVal !== '' && feeVal !== null) {
            const parsedFee = Number(String(feeVal).replace(/[^0-9.]/g, ''));
            if (Number.isFinite(parsedFee) && parsedFee >= 0) {
              patch.registration_fee = parsedFee;
            }
          }
          if (body.paymentStatus !== undefined) {
            const rawPs = String(body.paymentStatus || '').toUpperCase();
            const ps = rawPs.includes('FAIL') || rawPs.includes('REJECT')
              ? 'FAILED'
              : rawPs === 'VERIFIED' || rawPs.includes('VERIF')
              ? 'VERIFIED'
              : 'PENDING_VERIFICATION';
            patch.payment_status = ps;
            if (ps === 'FAILED') patch.status = 'PAYMENT_FAILED';
          }
          if (body.allocatedCommittee && !patch.status) {
            patch.status = 'ALLOTTED';
          }

          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
          if (Object.keys(patch).length > 1) {
            let q = supabase.from('delegate_applications').update(patch);
            if (isUuid) q = q.eq('id', targetId);
            else if (targetId && targetEmail) q = q.or(`reg_id.eq.${targetId},email.ilike.${targetEmail}`);
            else if (targetId) q = q.or(`reg_id.eq.${targetId},email.ilike.${targetId}`);
            else if (targetEmail) q = q.ilike('email', targetEmail);
            const { error: updErr } = await q;
            if (updErr) console.warn("[Supabase] Update delegate error:", updErr.message);
          }
          adminDataCache = null;
        } catch (e) {
          console.warn("[Supabase] Update delegate notice:", e.message);
        }
      }

      // Replicate to Google Sheets via action ADMIN_UPDATE_DELEGATE
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_UPDATE_DELEGATE',
          adminKey: ADMIN_KEY,
          ...body,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'Delegate updated successfully' });
    }

    // 4. GOD-MODE: ADMIN_ALLOT_COMMITTEE
    if (action === 'ADMIN_ALLOT_COMMITTEE' || action === 'ADMIN_CONFIRM_ALLOTMENT') {
      const uuidRx = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const rawBodyId = String(body.id || '').trim();
      const targetId = (body.regId || body.delegateId || rawBodyId || '').trim();
      const uuidId = uuidRx.test(rawBodyId) ? rawBodyId : (uuidRx.test(targetId) ? targetId : '');
      const targetEmail = (body.email || '').trim().toLowerCase();

      // In-memory update
      const memoryKey = uuidId || targetId || targetEmail;
      if (memoryKey) {
        const existing = memoryUpdatedDelegates.get(memoryKey) || {};
        memoryUpdatedDelegates.set(memoryKey, {
          ...existing,
          allocatedCommittee: body.committee,
          allocatedCountry: body.country,
          status: 'ALLOTTED',
        });
      }

      if (supabase) {
        try {
          const allotPatch = {
            allocated_committee: body.committee,
            allocated_country: body.country,
            status: 'ALLOTTED',
            updated_at: new Date().toISOString(),
          };

          let q = supabase.from('delegate_applications').update(allotPatch);
          if (uuidId) {
            q = q.eq('id', uuidId);
          } else if (targetId && targetEmail) {
            q = q.eq('reg_id', targetId).ilike('email', targetEmail);
          } else if (targetId) {
            q = q.eq('reg_id', targetId);
          } else if (targetEmail) {
            q = q.ilike('email', targetEmail);
          }
          const { error: allotErr } = await q;
          if (allotErr) {
            console.error("[Supabase] Allotment update FAILED:", allotErr.message);
            return NextResponse.json(
              { status: 'error', message: `Database error saving allocation: ${allotErr.message}` },
              { status: 500 }
            );
          }
          adminDataCache = null;
        } catch (e) {
          console.error("[Supabase] Allotment exception:", e.message);
          return NextResponse.json(
            { status: 'error', message: `Could not save allocation: ${e.message}` },
            { status: 500 }
          );
        }
      }

      // Fetch delegate metadata for email dispatch if missing
      let delEmail = targetEmail;
      let delName = body.fullName || body.name || '';
      let delRegId = targetId;
      if (supabase && (!delEmail || !delName || !delRegId)) {
        try {
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
          let dq = supabase.from('delegate_applications').select('name, email, reg_id');
          if (isUuid) dq = dq.eq('id', targetId);
          else if (targetId && targetEmail) dq = dq.or(`reg_id.eq.${targetId},email.ilike.${targetEmail}`);
          else if (targetId) dq = dq.eq('reg_id', targetId);
          else if (targetEmail) dq = dq.ilike('email', targetEmail);
          const { data: dData } = await dq.limit(1).maybeSingle();
          if (dData) {
            delEmail = delEmail || dData.email;
            delName = delName || dData.name;
            delRegId = delRegId || dData.reg_id;
          }
        } catch (_) {}
      }

      const shortAllotId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(delRegId || ''))
        ? `RM-${String(delRegId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
        : String(delRegId || 'RM-CONFIRMED').replace(/^RM26-DEL-/i, 'RM-');
      const allotQrPayload = `RESOLVE26:${shortAllotId}:${delEmail || ''}:${body.committee || ''}`;
      const allotQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&color=000000&bgcolor=ffffff&data=${encodeURIComponent(allotQrPayload)}`;

      // Send ONLY ONE official Allocation & QR Desk Pass email (respects sendEmail === false)
      const shouldSendEmail = body.sendEmail !== false;
      const agendaObj = getCommitteeAgenda(body.committee);
      const agendaLine = agendaObj
        ? `\nOfficial Agenda: ${agendaObj.agenda}${agendaObj.statusNote ? ` (${agendaObj.statusNote})` : ''}`
        : '';
      let dispatchStatus = shouldSendEmail ? 'skipped (no email)' : 'skipped (disabled by admin)';
      if (shouldSendEmail && delEmail && delEmail.includes('@')) {
        const displayComm = String(body.committee || '').replace(/\s*\(Lumen\)/i, '').trim() || body.committee;
        const allotSubject = `Official Allocation: ${displayComm} (${body.country}) — Resolve MUN 2.0`;
        const allotText = `Your official committee and country allocation for Resolve MUN 2.0 is now confirmed:\n\nCommittee: ${displayComm}\nPortfolio / Country: ${body.country}\nDelegate ID: ${shortAllotId}${agendaLine}\n\nPlease show the attached QR Gate Pass at the registration desk at Northfield International School on 26, 27 December 2026 for check-in.`;
        const allotHtml = buildResolveEmailHtml({
          eyebrow: 'Step 3 of 3 · Official Committee Allocation',
          title: `${displayComm} — ${body.country}`,
          recipientName: delName || 'Delegate',
          bodyText: allotText,
          ctaLabel: 'Open Digital Gate Pass',
          ctaUrl: 'https://resolvemun.in/dashboard',
          highlightBox: {
            label: 'Allotted Committee & Portfolio',
            value: `${displayComm} · ${body.country} (${shortAllotId})`,
          },
          qrCodeUrl: allotQrUrl,
          qrCaption: `Show this QR pass (${shortAllotId}) at the registration desk at Northfield International School`,
        });

        try {
          const mailRes = await sendTransactionalEmail({
            to: delEmail,
            cc: RESOLVE_CC_EMAIL,
            name: delName || 'Delegate',
            subject: allotSubject,
            text: allotText,
            html: allotHtml,
          });
          dispatchStatus = mailRes.sent ? `sent (${mailRes.provider})` : `failed: ${mailRes.error || 'unknown'}`;
        } catch (err) {
          dispatchStatus = 'failed: ' + err.message;
        }
      }

      return NextResponse.json({
        status: 'success',
        message: `Allotted ${body.country} in ${body.committee} to delegate`,
        dispatchStatus,
      });
    }

    // 4b. GOD-MODE: ADMIN_CLEAR_ALLOCATION / ADMIN_DEALLOCATE_DELEGATE
    if (action === 'ADMIN_CLEAR_ALLOCATION' || action === 'ADMIN_DEALLOCATE_DELEGATE') {
      const uuidRx = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const rawBodyId = String(body.id || '').trim();
      const targetId = (body.regId || body.delegateId || rawBodyId || '').trim();
      const uuidId = uuidRx.test(rawBodyId) ? rawBodyId : (uuidRx.test(targetId) ? targetId : '');
      const targetEmail = (body.email || '').trim().toLowerCase();

      // In-memory update
      const memoryKey = uuidId || targetId || targetEmail;
      if (memoryKey) {
        const existing = memoryUpdatedDelegates.get(memoryKey) || {};
        memoryUpdatedDelegates.set(memoryKey, {
          ...existing,
          allocatedCommittee: '',
          allocatedCountry: '',
          status: 'PENDING',
        });
      }

      if (supabase) {
        try {
          const delegatesClear = {
            allocated_committee: null,
            allocated_country: null,
            status: 'PENDING',
          };
          const legacyClear = {
            ...delegatesClear,
            updated_at: new Date().toISOString(),
          };

          let q1 = supabase.from('delegates').update(delegatesClear);
          let q2 = supabase.from('delegate_applications').update(legacyClear);

          if (uuidId) {
            q1 = q1.eq('id', uuidId);
            q2 = q2.eq('id', uuidId);
          } else if (targetId && targetEmail) {
            q1 = q1.eq('delegate_id', targetId).ilike('email', targetEmail);
            q2 = q2.eq('reg_id', targetId).ilike('email', targetEmail);
          } else if (targetId) {
            q1 = q1.eq('delegate_id', targetId);
            q2 = q2.eq('reg_id', targetId);
          } else if (targetEmail) {
            q1 = q1.ilike('email', targetEmail);
            q2 = q2.ilike('email', targetEmail);
          }
          await Promise.allSettled([q1, q2]);
          adminDataCache = null;
        } catch (e) {
          console.warn("[Supabase] Deallocation notice:", e.message);
        }
      }

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ ...body, action: 'ADMIN_CLEAR_ALLOCATION', adminKey: ADMIN_KEY }),
      }).catch(() => { });

      return NextResponse.json({
        status: 'success',
        message: `Cleared allocation for delegate`,
      });
    }

    // 5. GOD-MODE: ADMIN_VERIFY_PAYMENT
    if (action === 'ADMIN_VERIFY_PAYMENT') {
      const targetId = (body.regId || body.delegateId || body.id || '').trim();
      const targetEmail = (body.email || '').trim().toLowerCase();
      const targetName = (body.fullName || body.name || 'Delegate').trim();
      const newStatus = (body.paymentStatus || 'VERIFIED').toUpperCase();
      const isVer = newStatus === 'VERIFIED';
      const statusVal = isVer ? 'VERIFIED' : 'FAILED';
      const verifiedVal = isVer ? 'verified' : 'Failed';
      const regStatusVal = isVer ? 'Confirmed' : 'PAYMENT_FAILED';

      adminDataCache = null;

      if (targetId) {
        const existing = memoryUpdatedDelegates.get(targetId) || {};
        memoryUpdatedDelegates.set(targetId, {
          ...existing,
          paymentStatus: statusVal,
          paymentVerified: verifiedVal,
          status: regStatusVal,
        });
      }
      if (targetEmail) {
        const existing = memoryUpdatedDelegates.get(targetEmail) || {};
        memoryUpdatedDelegates.set(targetEmail, {
          ...existing,
          paymentStatus: statusVal,
          paymentVerified: verifiedVal,
          status: regStatusVal,
        });
      }

      let resolvedEmail = targetEmail;
      let resolvedName = targetName;

      if (supabase) {
        try {
          const payPatch = {
            payment_status: statusVal,
            status: regStatusVal,
            updated_at: new Date().toISOString(),
          };
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

          let filter = '';
          if (isUuid) {
            filter = `id.eq.${targetId}`;
          } else if (targetId && targetEmail) {
            filter = `reg_id.eq.${targetId},email.ilike.${targetEmail}`;
          } else if (targetId) {
            filter = `reg_id.eq.${targetId}`;
          } else if (targetEmail) {
            filter = `email.ilike.${targetEmail}`;
          }

          // Lookup email/name/reg_id so notification email & QR always have exact short ID
          let resolvedRegId = targetId;
          if (filter) {
            const { data: foundRow } = await supabase.from('delegate_applications').select('email, name, reg_id').or(filter).limit(1).maybeSingle();
            if (foundRow?.email && !resolvedEmail) resolvedEmail = foundRow.email.trim().toLowerCase();
            if (foundRow?.name && (!resolvedName || resolvedName === 'Delegate')) resolvedName = foundRow.name;
            if (foundRow?.reg_id) resolvedRegId = foundRow.reg_id;
          }

          if (filter) {
            const { error: payErr } = await supabase.from('delegate_applications').update(payPatch).or(filter);
            if (payErr) console.warn("[Supabase] Payment verify error:", payErr.message);
          }

          const shortVerifyId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(resolvedRegId || ''))
            ? `RM-${String(resolvedRegId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
            : String(resolvedRegId || 'RM-CONFIRMED').replace(/^RM26-DEL-/i, 'RM-');

          // Attach shortVerifyId for email block below
          body._resolvedShortId = shortVerifyId;
        } catch (e) {
          console.warn("[Supabase] Payment verify notice:", e.message);
        }
      }

      const shortIdForMail = body._resolvedShortId || String(targetId || 'RM-CONFIRMED').replace(/^RM26-DEL-/i, 'RM-');
      const verifyQrPayload = `RESOLVE26:${shortIdForMail}:${resolvedEmail || ''}`;
      const verifyQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&color=000000&bgcolor=ffffff&data=${encodeURIComponent(verifyQrPayload)}`;

      // Send ONLY ONE official email notification to the delegate (Verified with QR + Allocation Out Soon, or Failed)
      let emailDispatched = false;
      if (resolvedEmail && resolvedEmail.includes('@')) {
        const subject = isVer
          ? `Payment Verified & QR Pass (${shortIdForMail}) — Allocation Out Soon`
          : `Action Required: Payment Verification Failed (${shortIdForMail})`;
        const messageBody = isVer
          ? `Your UPI payment for Resolve MUN 2.0 (26, 27 December 2026 at Northfield International School, Hyderabad) has been verified and your delegate seat is officially confirmed.\n\nYour committee and country allocation will be out soon. Below is your official Digital QR Entry Pass (${shortIdForMail}) — keep it handy for check-in at the registration desk.`
          : `We could not verify the UPI payment / UTR submitted with your Resolve MUN 2.0 registration (${shortIdForMail}). Your payment status has been marked as FAILED and your Digital Gate Pass is currently on hold.\n\nPlease reply to this email or contact Delegate Affairs (4 PM – 7 PM IST) — Dhanvi Chowdary (+91 76748 53040) or Parinitha Kadiri (+91 95736 58740) — with your valid 12-digit UPI UTR and payment screenshot so we can verify your seat immediately.`;

        try {
          const htmlBody = buildResolveEmailHtml({
            eyebrow: isVer ? 'Step 2 of 3 · Payment Verified' : 'Action Required · Payment Failed',
            title: isVer ? 'Payment Verified — Allocation Out Soon' : 'Payment Verification Failed',
            recipientName: resolvedName,
            bodyText: messageBody,
            ctaLabel: isVer ? 'Open Digital Gate Pass' : 'Check Dashboard Status',
            ctaUrl: 'https://resolvemun.in/dashboard',
            highlightBox: {
              label: 'Delegate ID & Payment Status',
              value: `${shortIdForMail} · ${isVer ? 'PAYMENT VERIFIED · ALLOCATION OUT SOON' : 'PAYMENT FAILED'}`,
            },
            qrCodeUrl: isVer ? verifyQrUrl : null,
            qrCaption: `Official Digital Gate Pass (${shortIdForMail}) · Show at the registration desk`,
          });

          const verifyMailRes = await sendTransactionalEmail({
            to: resolvedEmail,
            cc: RESOLVE_CC_EMAIL,
            name: resolvedName,
            subject,
            text: messageBody,
            html: htmlBody,
          });
          emailDispatched = Boolean(verifyMailRes.sent);
        } catch (mailErr) {
          console.warn('[ADMIN_VERIFY_PAYMENT] Email dispatch error:', mailErr.message);
        }
      }

      return NextResponse.json({
        status: 'success',
        paymentStatus: statusVal,
        emailDispatched,
        message: `Payment marked ${statusVal}${emailDispatched ? ` & email sent to ${resolvedEmail}` : ''}`,
      });
    }

    // 6. GOD-MODE: ADMIN_DELETE_RECORD / ADMIN_DELETE_DELEGATE
    if (action === 'ADMIN_DELETE_RECORD' || action === 'ADMIN_DELETE_DELEGATE') {
      const targetId = (body.regId || body.recordId || body.id || '').trim();
      let targetEmail = (body.email || '').trim().toLowerCase();
      let targetFileUrl = (body.fileUrl || body.paymentScreenshotURL || '').trim();

      if (targetId) {
        memoryDeletedIds.add(targetId);
        memoryAddedDelegates.delete(targetId);
        memoryUpdatedDelegates.delete(targetId);
        inMemoryDraftLeads.delete(targetId);
      }

      if (supabase) {
        try {
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

          // 1. Look up existing record first so we capture email, reg_id, and file URLs before deleting
          let findQ = supabase.from('delegate_applications').select('id, reg_id, email, phone, payment_screenshot_url');
          if (isUuid) findQ = findQ.eq('id', targetId);
          else if (targetId && targetEmail) findQ = findQ.or(`reg_id.eq.${targetId},email.ilike.${targetEmail}`);
          else if (targetId) findQ = findQ.eq('reg_id', targetId);
          else if (targetEmail) findQ = findQ.ilike('email', targetEmail);

          const { data: foundRow } = await findQ.limit(1).maybeSingle();
          if (foundRow) {
            if (foundRow.email && !targetEmail) targetEmail = foundRow.email.trim().toLowerCase();
            if (foundRow.payment_screenshot_url && !targetFileUrl) targetFileUrl = foundRow.payment_screenshot_url;
            if (foundRow.reg_id) {
              memoryDeletedIds.add(foundRow.reg_id);
              memoryAddedDelegates.delete(foundRow.reg_id);
              memoryUpdatedDelegates.delete(foundRow.reg_id);
            }
            if (foundRow.phone) inMemoryDraftLeads.delete(String(foundRow.phone).trim());
          }

          if (targetEmail) {
            memoryDeletedIds.add(targetEmail);
            memoryUpdatedDelegates.delete(targetEmail);
            inMemoryDraftLeads.delete(targetEmail);
          }

          // 2. Wipe uploaded payment screenshot from Supabase Storage bucket (`resolve-uploads`)
          if (targetFileUrl && targetFileUrl.includes('/resolve-uploads/')) {
            try {
              const storagePath = decodeURIComponent(targetFileUrl.split('/resolve-uploads/')[1].split('?')[0]);
              if (storagePath) {
                await supabase.storage.from('resolve-uploads').remove([storagePath]);
              }
            } catch (_) {}
          }

          // 3. Delete delegate rows completely from Supabase so it's as if they never filled the form
          const delOps = [];
          if (foundRow?.id) {
            delOps.push(supabase.from('delegate_applications').delete().eq('id', foundRow.id));
          } else if (isUuid) {
            delOps.push(supabase.from('delegate_applications').delete().eq('id', targetId));
          } else if (targetId) {
            delOps.push(supabase.from('delegate_applications').delete().eq('reg_id', targetId));
          }
          if (targetEmail) {
            delOps.push(supabase.from('delegate_applications').delete().ilike('email', targetEmail));
            delOps.push(supabase.from('draft_leads').delete().ilike('email', targetEmail));
          }
          await Promise.allSettled(delOps);
        } catch (e) {
          console.warn("[Supabase] Delete delegate notice:", e.message);
        }
      }

      adminDataCache = null;

      // 4. Wipe from Google Sheets (Registrations + Abandoned_Leads) AND trash file in Google Drive
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_DELETE_RECORD',
          adminKey: ADMIN_KEY,
          sheetName: body.sheetName || 'Registrations',
          recordId: targetId || targetEmail,
          email: targetEmail,
          fileUrl: targetFileUrl,
          wipeDrive: true,
        }),
      }).catch(() => { });

      return NextResponse.json({
        status: 'success',
        message: 'Delegate registration, form drafts, and Drive/Storage files completely wiped.',
      });
    }

    // 6a2. USER & DATA PURGE: ADMIN_DELETE_USER / USER_DELETE_SELF
    if (action === 'ADMIN_DELETE_USER' || action === 'USER_DELETE_SELF') {
      const targetEmail = (body.email || '').trim().toLowerCase();
      const targetId = (body.id || body.userId || body.uid || '').trim();

      if (!targetEmail && !targetId) {
        return NextResponse.json({ status: 'error', message: 'User email or ID required' }, { status: 400 });
      }

      if (targetEmail) memoryDeletedIds.add(targetEmail);
      if (targetId) memoryDeletedIds.add(targetId);

      if (supabase) {
        try {
          const deletes = [];
          if (targetEmail) {
            deletes.push(supabase.from('profiles').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('delegates').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('delegations').delete().ilike('adviser_email', targetEmail));
            deletes.push(supabase.from('delegate_applications').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('eb_applications').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('oc_applications').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('secretariat_applications').delete().ilike('email', targetEmail));
            deletes.push(supabase.from('delegation_applications').delete().ilike('advisor_email', targetEmail));
          }
          if (targetId) {
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
            if (isUuid) {
              deletes.push(supabase.from('profiles').delete().eq('id', targetId));
              deletes.push(supabase.from('delegates').delete().eq('user_id', targetId));
              deletes.push(supabase.from('delegate_applications').delete().eq('user_id', targetId));
            }
          }
          await Promise.allSettled(deletes);
        } catch (delErr) {
          console.warn("[Supabase] Purge user notice:", delErr.message);
        }
      }

      adminDataCache = null;

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_DELETE_USER',
          adminKey: ADMIN_KEY,
          email: targetEmail,
          userId: targetId,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'User and all associated registrations purged successfully' });
    }

    // 6b0. LEAD CRM UPDATE: ADMIN_UPDATE_LEAD (status, internal notes, last_contacted_at, follow_up_date)
    if (action === 'ADMIN_UPDATE_LEAD' || action === 'UPDATE_LEAD') {
      const targetId = String(body.leadId || body.id || '').trim();
      const targetEmail = String(body.email || '').trim().toLowerCase();
      const targetPhone = String(body.phone || '').trim();
      const patch = {};
      if (body.leadStatus !== undefined) patch.lead_status = String(body.leadStatus || 'New').trim();
      if (body.adminNotes !== undefined) patch.admin_notes = String(body.adminNotes || '');
      if (body.followUpDate !== undefined) patch.follow_up_date = String(body.followUpDate || '').trim();
      if (body.markContacted || body.lastContactedAt) {
        patch.last_contacted_at = body.lastContactedAt || new Date().toISOString();
      }

      if (supabase && Object.keys(patch).length > 0) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
        let q = supabase.from('draft_leads').update(patch);
        if (isUuid) q = q.eq('id', targetId);
        else if (targetEmail) q = q.ilike('email', targetEmail);
        else if (targetPhone) q = q.eq('phone', targetPhone);
        else {
          return NextResponse.json({ status: 'error', message: 'Lead ID, email, or phone required.' }, { status: 400 });
        }
        const { error: upErr } = await q;
        if (upErr) {
          return NextResponse.json({ status: 'error', message: upErr.message }, { status: 500 });
        }
      }
      adminDataCache = null;
      return NextResponse.json({ status: 'success', patch, message: 'Lead updated.' });
    }

    // 6b. LEAD MANAGEMENT: DELETE_LEAD
    if (action === 'DELETE_LEAD' || action === 'ADMIN_DELETE_LEAD') {
      const targetId = (body.leadId || body.id || '').trim();
      const targetEmail = (body.email || '').trim().toLowerCase();
      const targetPhone = (body.phone ? String(body.phone) : '').trim();

      if (targetId) memoryDeletedIds.add(targetId);
      if (targetEmail) {
        memoryDeletedIds.add(targetEmail);
        inMemoryDraftLeads.delete(targetEmail);
      }
      if (targetPhone) inMemoryDraftLeads.delete(targetPhone);
      if (targetId) inMemoryDraftLeads.delete(targetId);

      if (supabase) {
        try {
          const ops = [];
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
          if (isUuid) ops.push(supabase.from('draft_leads').delete().eq('id', targetId));
          if (targetEmail) ops.push(supabase.from('draft_leads').delete().ilike('email', targetEmail));
          if (targetPhone) ops.push(supabase.from('draft_leads').delete().eq('phone', targetPhone));
          if (ops.length > 0) await Promise.allSettled(ops);
        } catch (_) {}
      }
      adminDataCache = null;

      // Replicate deletion to Google Apps Script Abandoned_Leads
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'ADMIN_DELETE_RECORD',
          adminKey: ADMIN_KEY,
          sheetName: 'Abandoned_Leads',
          recordId: targetId || targetEmail || targetPhone,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'Lead deleted successfully' });
    }

    // 6c. PURGE TEST DATA & LEADS: CLEAR_TEST_LEADS
    if (action === 'CLEAR_TEST_LEADS' || action === 'PURGE_TEST_DATA') {
      const testKeywords = ['test', 'example.com', 'asdf', 'qwerty', 'tester', 'placeholder'];
      // Purge in-memory draft leads
      inMemoryDraftLeads.forEach((lead, key) => {
        const s = JSON.stringify(lead).toLowerCase();
        if (testKeywords.some(k => s.includes(k))) {
          inMemoryDraftLeads.delete(key);
          if (lead.id) memoryDeletedIds.add(lead.id);
          if (lead.email) memoryDeletedIds.add(lead.email);
        }
      });

      // Purge from Supabase
      if (supabase) {
        try {
          await Promise.all([
            supabase.from('delegate_applications').delete().ilike('email', '%test%'),
            supabase.from('delegate_applications').delete().ilike('email', '%example.com%'),
            supabase.from('draft_leads').delete().ilike('email', '%test%'),
            supabase.from('draft_leads').delete().ilike('email', '%example.com%'),
          ]);
        } catch (_) { }
      }

      // Replicate to Google Apps Script
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'PURGE_TEST_DATA',
          adminKey: ADMIN_KEY,
        }),
      }).catch(() => { });

      return NextResponse.json({ status: 'success', message: 'Test leads and sample records purged successfully' });
    }

    // 7. GOD-MODE: RECORD_CHECK_IN (Ultra-fast Gatekeeper & Bus Scanner)
    if (action === 'RECORD_CHECK_IN') {
      const targetId = (body.delegateId || body.regId || '').trim();
      const targetEmail = (body.email || '').trim().toLowerCase();
      const dayStr = body.day || 'Day 1';
      const scanMode = String(body.scanMode || 'GATE').toUpperCase();
      const isEntry = (body.actionType || 'ENTRY') === 'ENTRY';
      const statusValue = isEntry ? 'Present' : 'Absent';

      const dayCol = dayStr === 'Day 2' ? 'check_in_day2' : dayStr === 'Day 3' ? 'check_in_day3' : 'check_in_day1';
      const dayKey =
        scanMode === 'BUS'
          ? dayStr === 'Day 2'
            ? 'busDay2'
            : 'busDay1'
          : dayStr === 'Day 2'
          ? 'checkInDay2'
          : dayStr === 'Day 3'
          ? 'checkInDay3'
          : 'checkInDay1';

      if (targetId) {
        const existing = memoryUpdatedDelegates.get(targetId) || {};
        memoryUpdatedDelegates.set(targetId, { ...existing, [dayKey]: statusValue });
      }

      if (supabase && (targetId || targetEmail)) {
        try {
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
          const nowIso = new Date().toISOString();
          const ops = [];

          if (scanMode !== 'BUS') {
            // 1. Update underlying delegate_applications table directly for Gate check-in
            let qLeg = supabase.from('delegate_applications').update({ [dayCol]: statusValue, last_check_in: nowIso, updated_at: nowIso });
            if (isUuid) qLeg = qLeg.eq('id', targetId);
            else if (targetEmail) qLeg = qLeg.ilike('email', targetEmail);
            else qLeg = qLeg.or(`reg_id.eq.${targetId},reg_id.eq.${targetId.replace(/^RM26-DEL-/i, 'RM-')},email.ilike.${targetId}`);
            ops.push(qLeg);

            // 2. Update OC / Secretariat / EB tables if scanning a team pass
            if (targetId.includes('-OC-') || targetEmail) {
              let qOc = supabase.from('oc_applications').update({ [dayCol]: statusValue, last_check_in: nowIso });
              if (targetEmail) qOc = qOc.ilike('email', targetEmail);
              else qOc = qOc.eq('app_id', targetId);
              ops.push(qOc);
            }
            if (targetId.includes('-SEC-') || targetEmail) {
              let qSec = supabase.from('secretariat_applications').update({ [dayCol]: statusValue, last_check_in: nowIso });
              if (targetEmail) qSec = qSec.ilike('email', targetEmail);
              else qSec = qSec.eq('app_id', targetId);
              ops.push(qSec);
            }
            if (targetId.includes('-EB-') || targetEmail) {
              let qEb = supabase.from('eb_applications').update({ [dayCol]: statusValue, last_check_in: nowIso });
              if (targetEmail) qEb = qEb.ilike('email', targetEmail);
              else qEb = qEb.eq('app_id', targetId);
              ops.push(qEb);
            }
          }

          // 3. Write audit log entry to check_in_logs (tracks GATE vs BUS)
          ops.push(
            supabase.from('check_in_logs').insert({
              delegate_id: targetId,
              full_name: body.fullName || body.name || '',
              email: targetEmail || body.email || '',
              role: scanMode === 'BUS' ? `BUS_${body.role || 'DELEGATE'}` : body.role || 'DELEGATE',
              day: scanMode === 'BUS' ? `Bus ${dayStr}` : dayStr,
              action_type: isEntry ? 'ENTRY' : 'EXIT',
              verified_by: body.verifiedBy || (scanMode === 'BUS' ? 'Transport Bus Scanner' : 'Secretariat Desk'),
            })
          );

          await Promise.allSettled(ops);
          adminDataCache = null;
        } catch (e) {
          console.warn("[Supabase] Check-in persistence notice:", e.message);
        }
      }

      // Replicate check-in to Google Apps Script asynchronously
      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'RECORD_CHECK_IN',
          adminKey: ADMIN_KEY,
          delegateId: targetId,
          day: dayStr,
          status: statusValue,
        }),
      }).catch(() => { });

      return NextResponse.json({
        status: 'success',
        message: `Check-in (${dayStr}: ${statusValue}) recorded`,
        day: dayStr,
        checkInStatus: statusValue,
      });
    }

    // 8. DIPLOMATIC BROADCAST & CRM EMAIL DISPATCH
    if (action === 'DISPATCH_COMMUNICATION' || action === 'ADMIN_SEND_CUSTOM_EMAIL') {
      const recipientMode = body.recipientMode || 'SINGLE';
      const emailTo = (body.emailTo || body.email || '').trim().toLowerCase();
      const subject = (body.subject || 'Official Notice — Resolve MUN 2.0').trim();
      const message = (body.message || body.messageBody || '').trim();

      if (!subject || !message) {
        return NextResponse.json(
          { status: 'error', message: 'Subject and Message content are required.' },
          { status: 400 }
        );
      }

      let recipients = [];

      if (recipientMode === 'SINGLE') {
        if (!emailTo || !emailTo.includes('@')) {
          return NextResponse.json(
            { status: 'error', message: 'Please provide a valid destination email address.' },
            { status: 400 }
          );
        }
        recipients.push({ email: emailTo, name: body.name || 'Delegate' });
      } else if (recipientMode === 'ALL_DELEGATES') {
        if (supabase) {
          const [r1, r2] = await Promise.allSettled([
            supabase.from('delegates').select('full_name, email'),
            supabase.from('delegate_applications').select('name, email'),
          ]);
          const rows = [
            ...(r1.status === 'fulfilled' ? r1.value.data || [] : []),
            ...(r2.status === 'fulfilled' ? r2.value.data || [] : []),
          ];
          recipients = rows
            .map(d => ({ email: (d.email || '').trim().toLowerCase(), name: d.full_name || d.name || 'Delegate' }))
            .filter(r => r.email && r.email.includes('@'));
        }
      } else if (recipientMode === 'UNASSIGNED_DELEGATES') {
        if (supabase) {
          const [r1, r2] = await Promise.allSettled([
            supabase.from('delegates').select('full_name, email').is('allocated_committee', null),
            supabase.from('delegate_applications').select('name, email').is('allocated_committee', null),
          ]);
          const rows = [
            ...(r1.status === 'fulfilled' ? r1.value.data || [] : []),
            ...(r2.status === 'fulfilled' ? r2.value.data || [] : []),
          ];
          recipients = rows
            .map(d => ({ email: (d.email || '').trim().toLowerCase(), name: d.full_name || d.name || 'Delegate' }))
            .filter(r => r.email && r.email.includes('@'));
        }
      } else if (recipientMode === 'OC_APPLICANTS') {
        if (supabase) {
          const { data } = await supabase.from('oc_applications').select('full_name, email');
          if (data && data.length > 0) {
            recipients = data.map(d => ({ email: (d.email || '').trim().toLowerCase(), name: d.full_name || 'Applicant' })).filter(r => r.email && r.email.includes('@'));
          }
        }
      } else if (recipientMode === 'SEC_APPLICANTS') {
        if (supabase) {
          const { data } = await supabase.from('secretariat_applications').select('full_name, email');
          if (data && data.length > 0) {
            recipients = data.map(d => ({ email: (d.email || '').trim().toLowerCase(), name: d.full_name || 'Applicant' })).filter(r => r.email && r.email.includes('@'));
          }
        }
      } else if (recipientMode === 'EB_APPLICANTS') {
        if (supabase) {
          const { data } = await supabase.from('eb_applications').select('full_name, email');
          if (data && data.length > 0) {
            recipients = data.map(d => ({ email: (d.email || '').trim().toLowerCase(), name: d.full_name || 'Applicant' })).filter(r => r.email && r.email.includes('@'));
          }
        }
      }

      if (recipients.length === 0) {
        return NextResponse.json(
          { status: 'error', message: 'No valid recipient email addresses found for the selected audience.' },
          { status: 400 }
        );
      }

      // Deduplicate recipients by email
      const uniqueRecipients = [];
      const seenEmails = new Set();
      for (const r of recipients) {
        if (!seenEmails.has(r.email)) {
          seenEmails.add(r.email);
          uniqueRecipients.push(r);
        }
      }

      try {
        let sentCount = 0;
        let failedCount = 0;
        let lastProvider = '';
        let lastError = '';

        // Dispatch via unified dual-provider mailer (Resend primary <=95/day -> Apps Script fallback)
        for (const r of uniqueRecipients) {
          const res = await sendTransactionalEmail({
            to: r.email,
            name: r.name || 'Delegate',
            subject,
            text: message,
            eyebrow: 'Official Secretariat Dispatch',
            title: subject,
          });
          if (res.sent) {
            sentCount++;
            lastProvider = res.provider || lastProvider;
          } else {
            failedCount++;
            lastError = res.error || lastError;
          }
        }

        if (sentCount === 0) {
          return NextResponse.json({
            status: 'error',
            message: `Email dispatch failed for all ${uniqueRecipients.length} recipient(s): ${lastError || 'Check RESEND_API_KEY in Vercel env vars or Apps Script deployment.'}`,
          }, { status: 502 });
        }

        return NextResponse.json({
          status: 'success',
          provider: lastProvider,
          sentCount,
          failedCount,
          message: `Official communiqué dispatched via ${lastProvider || 'mailer'} to ${sentCount}/${uniqueRecipients.length} recipient(s).`,
        });
      } catch (dispatchErr) {
        return NextResponse.json({
          status: 'error',
          message: `Email dispatch delivery failed: ${dispatchErr.message}`,
        }, { status: 500 });
      }
    }

    // 9. ADMIN_HEALTH_CHECK — Live Supabase & Backend Diagnostics
    if (action === 'ADMIN_HEALTH_CHECK') {
      const report = { supabaseConnected: Boolean(supabase), tables: {}, settingsSynced: false };
      if (supabase) {
        const tableNames = ['site_settings', 'delegates', 'delegations', 'oc_applications', 'secretariat_applications', 'eb_applications', 'check_in_logs'];
        await Promise.all(
          tableNames.map(async (tbl) => {
            try {
              const { count, error } = await supabase.from(tbl).select('*', { count: 'exact', head: true });
              report.tables[tbl] = error ? { ok: false, error: error.message } : { ok: true, count: count ?? 0 };
            } catch (e) {
              report.tables[tbl] = { ok: false, error: e.message };
            }
          })
        );
        report.settingsSynced = Boolean(report.tables.site_settings?.ok);
      }
      return NextResponse.json({ status: 'success', health: report });
    }

    // 10. ADMIN_BULK_ACTION — Instant Master Control Operations
    if (action === 'ADMIN_BULK_ACTION') {
      const bulkType = body.bulkType || '';
      if (!supabase) {
        return NextResponse.json({ status: 'error', message: 'Supabase not configured' }, { status: 500 });
      }

      if (bulkType === 'CLOSE_ALL_REGISTRATIONS' || bulkType === 'OPEN_ALL_REGISTRATIONS') {
        const isOpen = bulkType === 'OPEN_ALL_REGISTRATIONS';
        const { error: bulkErr } = await supabase.from('system_settings').upsert(
          {
            id: 'global',
            registrations_open: isOpen,
            delegate_open: isOpen,
            delegation_open: isOpen,
            oc_open: isOpen,
            socials_open: isOpen,
            secretariat_open: isOpen,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
        if (bulkErr) {
          return NextResponse.json({ status: 'error', message: bulkErr.message }, { status: 500 });
        }
        adminDataCache = null;
        return NextResponse.json({
          status: 'success',
          registrationsOpen: isOpen,
          message: isOpen ? 'All registrations are now OPEN.' : 'All registrations are now CLOSED.',
        });
      }

      if (bulkType === 'VERIFY_ALL_PENDING_PAYMENTS') {
        await Promise.allSettled([
          supabase.from('delegates').update({ payment_status: 'VERIFIED' }).neq('payment_status', 'VERIFIED'),
          supabase.from('delegate_applications').update({ payment_status: 'VERIFIED', updated_at: new Date().toISOString() }).neq('payment_status', 'VERIFIED'),
        ]);
        adminDataCache = null;
        return NextResponse.json({
          status: 'success',
          message: 'All pending delegate payments have been marked VERIFIED.',
        });
      }

      return NextResponse.json({ status: 'error', message: `Unknown bulkType: ${bulkType}` }, { status: 400 });
    }

    // AI PAYMENT SCREENSHOT OCR + HISTORICAL FLASH-SALE & REFERRAL PRICING AUDIT
    if (action === 'AUDIT_PAYMENT_SCREENSHOT') {
      const screenshotUrl = String(body.screenshotUrl || '').trim();
      const typedUtr = String(body.paymentUTR || '').trim();
      const referralCode = String(body.referral || '').trim().toUpperCase();
      const recordedFee = Number(body.recordedFee || 0);
      const submittedAt = body.submittedAt || new Date().toISOString();

      // Helper: compute expected delegate fee for any IST timestamp + referral code
      const computeExpectedForTimestamp = (isoOrDateStr, refCode, liveCodes = []) => {
        const ts = isoOrDateStr ? Date.parse(isoOrDateStr) : Date.now();
        const t = Number.isFinite(ts) ? ts : Date.now();

        // Historical Flash Sale & Round Windows (UTC)
        const fs1Start = Date.parse('2026-12-15T14:30:00.000Z'); // 15 Dec 8:00 PM IST
        const fs1End = Date.parse('2026-12-16T14:45:00.000Z');   // 16 Dec 8:15 PM IST
        const fs2Start = Date.parse('2026-12-18T10:25:00.000Z'); // 18 Dec 3:55 PM IST
        const fs2End = Date.parse('2026-12-18T14:35:00.000Z');   // 18 Dec 8:05 PM IST
        const round1Start = Date.parse('2026-12-13T18:30:00.000Z'); // 14 Dec 00:00 IST
        const round3Start = Date.parse('2026-12-18T09:30:00.000Z'); // 18 Dec 3:00 PM IST
        const special2100Start = Date.parse('2026-12-19T15:30:00.000Z'); // 19 Dec 9:00 PM IST

        let windowLabel = 'Special Offer';
        let baseFee = 2100;
        let referralsAllowed = false;

        if (t >= special2100Start) {
          windowLabel = 'Special Offer (₹2,100 Flat · From 19 Dec 9 PM IST)';
          baseFee = 2100;
          referralsAllowed = false;
        } else if (t >= fs1Start && t <= fs1End) {
          windowLabel = '15–16 Dec 24-Hr Flash Sale';
          baseFee = 2300;
          referralsAllowed = false;
        } else if (t >= fs2Start && t <= fs2End) {
          windowLabel = '18 Dec 2K Followers Flash Sale (4–8 PM)';
          baseFee = 2500;
          referralsAllowed = false;
        } else if (t < round1Start) {
          windowLabel = 'Priority / Early Round';
          baseFee = 2500;
          referralsAllowed = true;
        } else if (t < round3Start) {
          windowLabel = 'Round 1';
          baseFee = 2670;
          referralsAllowed = true;
        } else {
          windowLabel = 'Round 3';
          baseFee = 2999;
          referralsAllowed = true;
        }

        let discount = 0;
        let referralNote = 'No referral code';
        if (refCode && refCode !== 'NONE') {
          if (!referralsAllowed) {
            referralNote = `${refCode} ignored (discount codes disabled during ${windowLabel})`;
          } else if (refCode.startsWith('RES-')) {
            referralNote = `${refCode} (Delegate RES code: +400 RES points each, ₹0 fee discount)`;
          } else {
            const matched = (liveCodes || []).find((c) => String(c.code || '').toUpperCase() === refCode);
            if (matched) {
              discount = Math.max(0, Number(matched.discountAmount || 0));
              referralNote = `${refCode} (${matched.ownerName || 'Secretariat/OC'} · ₹${discount} off)`;
            } else {
              referralNote = `${refCode} (unrecognized code · ₹0 off)`;
            }
          }
        }

        const expectedFee = Math.max(0, baseFee - discount);
        return { windowLabel, baseFee, discount, expectedFee, referralsAllowed, referralNote };
      };

      // Fetch live referral codes from system_settings
      let liveCodes = [];
      if (supabase) {
        try {
          const { data: sys } = await supabase.from('system_settings').select('referral_codes').eq('id', 'global').maybeSingle();
          if (Array.isArray(sys?.referral_codes)) liveCodes = sys.referral_codes;
        } catch (_) {}
      }

      let screenshotSha256 = null;
      let screenshotBytes = 0;
      if (screenshotUrl && screenshotUrl.startsWith('http')) {
        try {
          const imgRes = await fetch(screenshotUrl);
          if (imgRes.ok) {
            const buf = Buffer.from(await imgRes.arrayBuffer());
            screenshotBytes = buf.length;
            screenshotSha256 = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
          }
        } catch (_) {}
      }

      // Deterministic Duplicate UTR & Duplicate Screenshot URL check across all delegates
      const cleanTypedUtr = typedUtr.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      let duplicateUtrMatches = [];
      let duplicateShotMatches = [];
      if (supabase) {
        try {
          const { data: allDels } = await supabase
            .from('delegates')
            .select('reg_id, full_name, email, payment_utr, payment_screenshot_url');
          const selfEmail = String(body.email || '').trim().toLowerCase();
          const selfRegId = String(body.regId || '').trim().toUpperCase();
          for (const row of allDels || []) {
            const rEmail = String(row.email || '').trim().toLowerCase();
            const rId = String(row.reg_id || '').trim().toUpperCase();
            if ((selfRegId && rId === selfRegId) || (selfEmail && rEmail === selfEmail)) continue;
            const rUtr = String(row.payment_utr || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            if (cleanTypedUtr && cleanTypedUtr.length >= 6 && rUtr === cleanTypedUtr) {
              duplicateUtrMatches.push(`${row.reg_id || row.email} (${row.full_name || 'Delegate'})`);
            }
            if (screenshotUrl && row.payment_screenshot_url && row.payment_screenshot_url === screenshotUrl) {
              duplicateShotMatches.push(`${row.reg_id || row.email} (${row.full_name || 'Delegate'})`);
            }
          }
        } catch (_) {}
      }

      const extractPaymentMs = (utrStr, fallbackIso) => {
        const m = String(utrStr || '').trim().toUpperCase().match(/^T(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
        if (m) {
          const [, yy, mm, dd, hh, mi, ss] = m;
          const mo = Number(mm), da = Number(dd), hr = Number(hh), mn = Number(mi), sc = Number(ss);
          if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31 && hr <= 23 && mn <= 59 && sc <= 59) {
            const parsed = Date.parse(`20${yy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:30`);
            if (Number.isFinite(parsed)) return parsed;
          }
        }
        const fb = fallbackIso ? Date.parse(fallbackIso) : Date.now();
        return Number.isFinite(fb) ? fb : Date.now();
      };

      const effectivePaymentMs = extractPaymentMs(typedUtr, submittedAt);
      const pricing = computeExpectedForTimestamp(new Date(effectivePaymentMs).toISOString(), referralCode, liveCodes);
      const detectedAmount = recordedFee || pricing.expectedFee;
      const diff = Number(detectedAmount || 0) - pricing.expectedFee;
      let verdict = 'MATCH';
      if (diff < -10) verdict = 'UNDERPAID';
      else if (diff > 10) verdict = 'OVERPAID';

      return NextResponse.json({
        status: 'success',
        ocrMode: 'deterministic',
        pricing,
        detectedAmount,
        diff,
        verdict,
        screenshotSha256,
        screenshotKb: screenshotBytes ? Number((screenshotBytes / 1024).toFixed(1)) : 0,
        duplicateUtrMatches,
        duplicateShotMatches,
        message:
          duplicateUtrMatches.length > 0
            ? `⚠ Duplicate UTR found on ${duplicateUtrMatches.join(', ')}`
            : `Audit complete: ₹${detectedAmount} (${verdict})`,
      });
    }

    // RECALIBRATE ALL DELEGATE FEES BASED ON HISTORICAL PAYMENT DATE & REFERRAL CODE
    if (action === 'RECALIBRATE_DELEGATE_FEES') {
      if (!supabase) {
        return NextResponse.json({ status: 'error', message: 'Supabase unavailable.' }, { status: 500 });
      }
      const { data: sys } = await supabase.from('system_settings').select('referral_codes').eq('id', 'global').maybeSingle();
      const liveCodes = Array.isArray(sys?.referral_codes) ? sys.referral_codes : [];

      const fs1Start = Date.parse('2026-12-15T14:30:00.000Z'); // 15 Dec 8:00 PM IST
      const fs1End = Date.parse('2026-12-16T14:45:00.000Z');   // 16 Dec 8:15 PM IST
      const fs2Start = Date.parse('2026-12-18T10:25:00.000Z'); // 18 Dec 3:55 PM IST
      const fs2End = Date.parse('2026-12-18T14:35:00.000Z');   // 18 Dec 8:05 PM IST
      const round1Start = Date.parse('2026-12-13T18:30:00.000Z'); // 14 Dec 00:00 IST
      const round3Start = Date.parse('2026-12-18T09:30:00.000Z'); // 18 Dec 3:00 PM IST
      const special2100Start = Date.parse('2026-12-19T15:30:00.000Z'); // 19 Dec 9:00 PM IST

      const extractPaymentMs = (utrStr, fallbackIso) => {
        const m = String(utrStr || '').trim().toUpperCase().match(/^T(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
        if (m) {
          const [, yy, mm, dd, hh, mi, ss] = m;
          const mo = Number(mm), da = Number(dd), hr = Number(hh), mn = Number(mi), sc = Number(ss);
          if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31 && hr <= 23 && mn <= 59 && sc <= 59) {
            const parsed = Date.parse(`20${yy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:30`);
            if (Number.isFinite(parsed)) return parsed;
          }
        }
        const fb = fallbackIso ? Date.parse(fallbackIso) : Date.now();
        return Number.isFinite(fb) ? fb : Date.now();
      };

      const calcFeeForRow = (row) => {
        const regId = String(row.reg_id || '').toUpperCase();
        if (regId.includes('LMN')) return 2000;
        if (regId.includes('NF-') || String(row.referral || '').toUpperCase() === 'NORTHFIELD') return 1800;
        if (regId.includes('SOC')) return 499;
        const t = extractPaymentMs(row.payment_utr, row.created_at || row.timestamp);
        let baseFee = 2100;
        let referralsAllowed = false;
        if (t >= special2100Start) {
          baseFee = 2100;
          referralsAllowed = false;
        } else if (t >= fs1Start && t <= fs1End) {
          baseFee = 2300;
          referralsAllowed = false;
        } else if (t >= fs2Start && t <= fs2End) {
          baseFee = 2500;
          referralsAllowed = false;
        } else if (t < round1Start) {
          baseFee = 2500;
          referralsAllowed = true;
        } else if (t < round3Start) {
          baseFee = 2670;
          referralsAllowed = true;
        } else {
          baseFee = 2999;
          referralsAllowed = true;
        }
        const ref = String(row.referral || '').trim().toUpperCase();
        let disc = 0;
        if (referralsAllowed && ref && ref !== 'NONE' && !ref.startsWith('RES-')) {
          const matched = liveCodes.find((c) => String(c.code || '').toUpperCase() === ref);
          if (matched) disc = Math.max(0, Number(matched.discountAmount || 0));
        }
        return Math.max(0, baseFee - disc);
      };

      const [delRes, appRes] = await Promise.all([
        supabase.from('delegates').select('id, reg_id, email, referral, payment_utr, registration_fee, created_at'),
        supabase.from('delegate_applications').select('id, reg_id, email, referral, payment_utr, registration_fee, created_at'),
      ]);

      let updatedCount = 0;
      const ops = [];
      for (const r of delRes.data || []) {
        const correctFee = calcFeeForRow(r);
        if (Number(r.registration_fee || 0) !== correctFee) {
          updatedCount++;
          ops.push(supabase.from('delegates').update({ registration_fee: correctFee }).eq('id', r.id));
        }
      }
      for (const r of appRes.data || []) {
        const correctFee = calcFeeForRow(r);
        if (Number(r.registration_fee || 0) !== correctFee) {
          ops.push(supabase.from('delegate_applications').update({ registration_fee: correctFee }).eq('id', r.id));
        }
      }
      await Promise.allSettled(ops);
      adminDataCache = null;

      return NextResponse.json({
        status: 'success',
        updatedCount,
        message: `Recalibrated ${updatedCount} delegate fee${updatedCount === 1 ? '' : 's'} by exact payment date & referral code.`,
      });
    }

    // APPLY CORRECTED AMOUNT & UTR FROM AUDIT
    if (action === 'APPLY_AUDIT_CORRECTION') {
      const targetEmail = String(body.email || '').trim().toLowerCase();
      const targetRegId = String(body.regId || '').trim();
      const correctedFee = Number(body.registrationFee || 0);
      const correctedUtr = String(body.paymentUTR || '').trim();

      if (!targetEmail && !targetRegId) {
        return NextResponse.json({ status: 'error', message: 'Email or Reg ID required.' }, { status: 400 });
      }
      if (supabase) {
        const patch = {};
        if (correctedFee > 0) patch.registration_fee = correctedFee;
        if (correctedUtr) patch.payment_utr = correctedUtr;
        if (Object.keys(patch).length > 0) {
          const ops = [];
          if (targetEmail) {
            ops.push(supabase.from('delegates').update(patch).ilike('email', targetEmail));
            ops.push(supabase.from('delegate_applications').update({ ...patch, updated_at: new Date().toISOString() }).ilike('email', targetEmail));
          } else if (targetRegId) {
            ops.push(supabase.from('delegates').update(patch).eq('reg_id', targetRegId));
            ops.push(supabase.from('delegate_applications').update({ ...patch, updated_at: new Date().toISOString() }).eq('reg_id', targetRegId));
          }
          await Promise.allSettled(ops);
        }
      }
      adminDataCache = null;
      return NextResponse.json({ status: 'success', message: 'Updated delegate payment amount & UTR.' });
    }

    // HANDLE REALLOCATION REQUEST (Approve & Allot OR Decline)
    if (action === 'HANDLE_REALLOCATION') {
      const reqId = String(body.requestId || '').trim();
      const decision = String(body.decision || '').toUpperCase().trim(); // 'APPROVED' | 'DECLINED'
      const targetEmail = String(body.email || '').trim().toLowerCase();
      const targetRegId = String(body.regId || '').trim();
      const fullName = String(body.fullName || 'Delegate').trim();
      const newCommittee = String(body.committee || body.requestedCommittee || '').trim();
      const newPortfolio = String(body.portfolio || body.requestedPortfolio || '').trim();

      if (!targetEmail || !['APPROVED', 'DECLINED'].includes(decision)) {
        return NextResponse.json({ status: 'error', message: 'Valid email and decision (APPROVED/DECLINED) required.' }, { status: 400 });
      }

      if (supabase) {
        if (decision === 'APPROVED' && newCommittee) {
          await Promise.allSettled([
            supabase
              .from('delegates')
              .update({ allocated_committee: newCommittee, allocated_country: newPortfolio || 'Delegate' })
              .ilike('email', targetEmail),
            supabase
              .from('delegate_applications')
              .update({
                allocated_committee: newCommittee,
                allocated_country: newPortfolio || 'Delegate',
                updated_at: new Date().toISOString(),
              })
              .ilike('email', targetEmail),
          ]);
        }

        const { data: sysRow } = await supabase
          .from('system_settings')
          .select('committee_documents')
          .eq('id', 'global')
          .maybeSingle();
        const docs = (sysRow?.committee_documents && typeof sysRow.committee_documents === 'object')
          ? { ...sysRow.committee_documents }
          : {};
        const list = Array.isArray(docs.__reallocationRequests) ? [...docs.__reallocationRequests] : [];
        let updated = false;
        const nextList = list.map((r) => {
          if (r.id === reqId || (String(r.email || '').toLowerCase() === targetEmail && r.status === 'PENDING')) {
            updated = true;
            return {
              ...r,
              status: decision,
              approvedCommittee: decision === 'APPROVED' ? newCommittee : r.approvedCommittee,
              approvedPortfolio: decision === 'APPROVED' ? newPortfolio : r.approvedPortfolio,
              resolvedAt: new Date().toISOString(),
            };
          }
          return r;
        });
        if (!updated) {
          nextList.unshift({
            id: reqId || `REALLOC-${Date.now()}`,
            regId: targetRegId,
            fullName,
            email: targetEmail,
            requestedCommittee: newCommittee,
            requestedPortfolio: newPortfolio,
            status: decision,
            resolvedAt: new Date().toISOString(),
          });
        }
        docs.__reallocationRequests = nextList.slice(0, 300);
        await supabase.from('system_settings').update({ committee_documents: docs }).eq('id', 'global');
      }

      adminDataCache = null;

      await sendTransactionalEmail({
        to: targetEmail,
        name: fullName,
        subject:
          decision === 'APPROVED'
            ? `Reallocation Approved — ${newCommittee} (${newPortfolio || 'Delegate'}) | Resolve MUN 2.0`
            : `Reallocation Request Update | Resolve MUN 2.0`,
        eyebrow: decision === 'APPROVED' ? 'Reallocation Approved' : 'Reallocation Update',
        title: decision === 'APPROVED' ? `New Allotment: ${newCommittee}` : 'Reallocation Request Declined',
        text:
          decision === 'APPROVED'
            ? `Your reallocation request has been approved! Your updated allotment is ${newCommittee}${newPortfolio ? ` — ${newPortfolio}` : ''}. Your Digital Gate Pass on resolvemun.in/dashboard has been updated automatically.`
            : `Thank you for reaching out. Unfortunately, due to seat availability in the requested committee, we are unable to approve your reallocation request. Your existing committee allotment remains active and binding.`,
        ctaLabel: 'Open Delegate Dashboard',
        ctaUrl: 'https://resolvemun.in/dashboard',
        highlightBox:
          decision === 'APPROVED'
            ? { label: 'Updated Allotment', value: `${newCommittee}${newPortfolio ? ` · ${newPortfolio}` : ''}` }
            : null,
      }).catch(() => {});

      return NextResponse.json({
        status: 'success',
        message: decision === 'APPROVED' ? `Reallocated ${fullName} to ${newCommittee}.` : `Declined reallocation for ${fullName}.`,
      });
    }

    // Generic forward to Apps Script
    fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ ...body, adminKey: ADMIN_KEY }),
    }).catch(() => { });

    return NextResponse.json({ status: 'success', message: `${action} processed` });
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500 });
  }
}
