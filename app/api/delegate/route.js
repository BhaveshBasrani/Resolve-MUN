import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getDelegateReferralCode, getStallCouponCode, calculateResStats, isReferralVerified } from '@/lib/referrals';
import { enforceRateLimit } from '@/lib/rateLimit';
import { sendTransactionalEmail, RESOLVE_CC_EMAIL } from '@/lib/mailer';

const APPS_SCRIPT_URL =
  process.env.NEXT_PUBLIC_GOOGLE_APP_SCRIPT_URL ||
  "https://script.google.com/macros/s/AKfycbyoC8dZ2L6h1Es_n3Rx3LRSwuiy_8iLklKerZK2jWseNBDzD4i3Gr7JHDNdS7jJzhuWEA/exec";

export async function GET(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'delegate_get', limit: 60, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.trim()?.toLowerCase();
    const userId = searchParams.get('userId')?.trim();

    if (!email && !userId) {
      return NextResponse.json({ found: false, message: 'Email or userId required' }, { status: 400 });
    }

    // 1. Check Supabase across all application tracks
    if (supabase && email) {
      try {
        // 1.0 Secretariat Roster Members -> route straight to Secretariat Dashboard
        try {
          const { data: rosterRow } = await supabase
            .from('secretariat_roster')
            .select('id, full_name, email, allotted_role, onboarded, avatar_url, bio')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();

          if (rosterRow) {
            return NextResponse.json({
              found: true,
              isSecretariatMember: true,
              redirectTo: '/secretariat',
              delegate: {
                ...rosterRow,
                id: rosterRow.id,
                regId: `RM-SEC-${String(rosterRow.id || '').replace(/-/g, '').slice(0, 4).toUpperCase() || 'TEAM'}`,
                delegateId: `RM-SEC-${String(rosterRow.id || '').replace(/-/g, '').slice(0, 4).toUpperCase() || 'TEAM'}`,
                fullName: rosterRow.full_name || 'Secretariat Member',
                email: rosterRow.email || email,
                institution: 'Resolve MUN 2.0 Secretariat',
                status: 'Approved',
                paymentStatus: 'VERIFIED',
                paymentUTR: 'SECRETARIAT-EXEMPT',
                allocatedCommittee: 'Resolve Secretariat',
                allocatedCountry: rosterRow.allotted_role || 'Secretariat Member',
                roleType: 'SECRETARIAT_ROSTER',
                isSecretariatMember: true,
                isApproved: true,
              },
            });
          }
        } catch (_) {}

        // 1A. Delegate (check 'delegates' then 'delegate_applications', and detect duplicate email registrations)
        let delRow = null;
        let duplicateRegIds = [];
        try {
          const [res1, res2] = await Promise.all([
            supabase.from('delegates').select('*').ilike('email', email).order('created_at', { ascending: false }),
            supabase.from('delegate_applications').select('*').ilike('email', email).order('created_at', { ascending: false }),
          ]);
          const rows1 = Array.isArray(res1.data) ? res1.data : [];
          const rows2 = Array.isArray(res2.data) ? res2.data : [];
          const allMatched = [...rows1, ...rows2];
          // Prefer full Delegate Pass (non-Socials) over a Socials-only pass on the same email
          const primaryDelegate = allMatched.find(
            (r) => !String(r.reg_id || r.delegate_id || '').toUpperCase().startsWith('RM-SOC-')
          );
          delRow = primaryDelegate || rows1[0] || rows2[0] || null;
          const idSet = new Set();
          [...rows1, ...rows2].forEach((r) => {
            const rid = String(r.reg_id || r.delegate_id || '').trim();
            if (rid) idSet.add(rid);
          });
          duplicateRegIds = Array.from(idSet);
        } catch (_) {}

        if (delRow) {
          const rawId = delRow.reg_id || delRow.delegate_id || delRow.regId || delRow.id;
          const resolvedRegId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(rawId || ''))
            ? `RM-${String(rawId).replace(/-/g, '').slice(0, 4).toUpperCase()}`
            : String(rawId || '').replace(/^RM26-DEL-/i, 'RM-');
          const personalRefCode = getDelegateReferralCode(resolvedRegId, delRow.email || email);
          const personalCouponCode = getStallCouponCode(resolvedRegId, delRow.email || email);

          // Query referrals attributed to this delegate's personal RES-XXXX code
          let referredRows = [];
          try {
            const [ref1, ref2] = await Promise.allSettled([
              supabase.from('delegates').select('full_name, email, payment_status, status, created_at').or(`referral.ilike.${personalRefCode},referral.ilike.${personalCouponCode}`),
              supabase.from('delegate_applications').select('name, email, payment_status, status, created_at').or(`referral.ilike.${personalRefCode},referral.ilike.${personalCouponCode}`),
            ]);
            const seen = new Set();
            const combined = [
              ...(ref1.status === 'fulfilled' ? ref1.value.data || [] : []),
              ...(ref2.status === 'fulfilled' ? ref2.value.data || [] : []),
            ];
            for (const row of combined) {
              const em = String(row.email || '').trim().toLowerCase();
              // Exclude self-referrals and duplicates
              if (em && em !== (delRow.email || email).toLowerCase() && !seen.has(em)) {
                seen.add(em);
                referredRows.push(row);
              }
            }
          } catch (_) {}

          const usedReferralCode = String(delRow.referral || delRow.referral_code || '').trim().toUpperCase();
          const hasMutualResBonus =
            usedReferralCode.startsWith('RES-') &&
            usedReferralCode.length >= 7 &&
            usedReferralCode !== personalRefCode.toUpperCase();
          const signupBonus = hasMutualResBonus
            ? { usedCode: usedReferralCode, verified: isReferralVerified(delRow) }
            : null;

          const referralStats = {
            code: personalRefCode,
            couponCode: personalCouponCode,
            ...calculateResStats(referredRows, signupBonus),
          };

          const delegate = {
            ...delRow,
            id: delRow.id,
            _id: delRow.id,
            regId: resolvedRegId,
            delegateId: resolvedRegId,
            referralCode: personalRefCode,
            couponCode: personalCouponCode,
            referralStats,
            fullName: delRow.full_name || delRow.name || '',
            name: delRow.full_name || delRow.name || '',
            email: delRow.email || '',
            phone: delRow.phone || '',
            grade: delRow.grade || '',
            dob: delRow.dob || '',
            institution: delRow.school || delRow.institute || delRow.institution || 'Individual Delegate',
            institute: delRow.school || delRow.institute || '',
            address: delRow.address || delRow.residential_address || '',
            transport: delRow.transport || delRow.transport_needed || 'No',
            experience: delRow.experience || delRow.mun_experience || '',
            emergencyName: delRow.emergency_name || delRow.parent_name || '',
            emergencyPhone: delRow.emergency_phone || delRow.parent_phone || '',
            pref1_committee: delRow.pref1_committee || '',
            pref1_country: delRow.pref1_country || delRow.pref1_portfolio1 || '',
            pref2_committee: delRow.pref2_committee || '',
            pref2_country: delRow.pref2_country || delRow.pref2_portfolio1 || '',
            pref3_committee: delRow.pref3_committee || '',
            pref3_country: delRow.pref3_country || delRow.pref3_portfolio1 || '',
            preferencesUpdatedCount: Number(delRow.preferences_updated_count || 0),
            preferencesLocked: Boolean(String(delRow.allocated_committee || '').trim()),
            pref1: delRow.pref1_committee
              ? `${delRow.pref1_committee} · ${[delRow.pref1_portfolio1 || delRow.pref1_country, delRow.pref1_portfolio2].filter(Boolean).join(' / ') || 'General'}`
              : null,
            pref2: delRow.pref2_committee
              ? `${delRow.pref2_committee} · ${[delRow.pref2_portfolio1 || delRow.pref2_country, delRow.pref2_portfolio2].filter(Boolean).join(' / ') || 'General'}`
              : null,
            pref3: delRow.pref3_committee
              ? `${delRow.pref3_committee} · ${[delRow.pref3_portfolio1 || delRow.pref3_country, delRow.pref3_portfolio2].filter(Boolean).join(' / ') || 'General'}`
              : null,
            status: delRow.status || 'Confirmed',
            paymentStatus: (() => {
              const rawPay = String(delRow.payment_status || '').toUpperCase().trim();
              const rawSt = String(delRow.status || '').toUpperCase().trim();
              if (rawPay.includes('FAIL') || rawPay.includes('REJECT') || rawSt.includes('FAIL')) return 'FAILED';
              if (rawPay.includes('PENDING') || rawPay.includes('REVIEW')) return 'PENDING_VERIFICATION';
              if (rawPay === 'VERIFIED' || rawPay === 'PAID' || rawPay === 'APPROVED' || rawPay === 'CONFIRMED') return 'VERIFIED';
              return 'PENDING_VERIFICATION';
            })(),
            paymentUTR: delRow.payment_utr || '',
            allocatedCommittee: delRow.allocated_committee || '',
            allocatedCountry: delRow.allocated_country || '',
            delegationCode: delRow.delegation_code || 'Independent',
            checkInDay1: delRow.check_in_day1 || 'Absent',
            checkInDay2: delRow.check_in_day2 || 'Absent',
            checkInDay3: delRow.check_in_day3 || 'Absent',
            roleType: 'DELEGATE',
            created_at: delRow.created_at || '',
            duplicateEmailCount: duplicateRegIds.length,
            duplicateRegIds,
          };
          return NextResponse.json({ found: true, delegate, referralStats });
        }

        // 1B. OC Applications
        const { data: ocRow } = await supabase
          .from('oc_applications')
          .select('*')
          .ilike('email', email)
          .limit(1)
          .maybeSingle();

        if (ocRow) {
          const ocStatusLower = String(ocRow.status || '').toLowerCase().trim();
          const ocApproved = ocStatusLower === 'approved' || ocStatusLower === 'accepted';
          return NextResponse.json({
            found: true,
            delegate: {
              ...ocRow,
              id: ocRow.id,
              regId: ocRow.app_id || `RM-OC-${String(ocRow.id).slice(0, 4).toUpperCase()}`,
              delegateId: ocRow.app_id || `RM-OC-${String(ocRow.id).slice(0, 4).toUpperCase()}`,
              fullName: ocRow.full_name || 'OC Applicant',
              email: ocRow.email || email,
              institution: ocRow.school || 'Organizing Committee',
              status: ocRow.status || 'Pending Approval',
              paymentStatus: ocApproved ? 'VERIFIED' : 'PENDING_VERIFICATION',
              paymentUTR: ocRow.payment_utr || 'OC-TRACK',
              allocatedCommittee: ocApproved ? (ocRow.allocated_department || 'Organizing Committee') : 'Application Under Review',
              allocatedCountry: ocApproved ? `OC Member (${ocRow.fee_tier || ocRow.payment_tier || 'Approved'})` : 'Pending Secretariat Approval',
              roleType: 'OC',
              isApproved: ocApproved,
            },
          });
        }

        // 1C. Secretariat Applications
        const { data: secRow } = await supabase
          .from('secretariat_applications')
          .select('*')
          .ilike('email', email)
          .limit(1)
          .maybeSingle();

        if (secRow) {
          const secStatusLower = String(secRow.status || '').toLowerCase().trim();
          const secApproved = secStatusLower === 'accepted' || secStatusLower === 'approved';
          return NextResponse.json({
            found: true,
            delegate: {
              ...secRow,
              id: secRow.id,
              regId: secRow.app_id || `RM-SEC-${String(secRow.id).slice(0, 4).toUpperCase()}`,
              delegateId: secRow.app_id || `RM-SEC-${String(secRow.id).slice(0, 4).toUpperCase()}`,
              fullName: secRow.full_name || 'Secretariat Applicant',
              email: secRow.email || email,
              institution: secRow.school_college || 'Secretariat',
              status: secRow.status || 'Pending Approval',
              paymentStatus: secApproved ? 'VERIFIED' : 'PENDING_VERIFICATION',
              paymentUTR: 'SECRETARIAT-EXEMPT',
              allocatedCommittee: secApproved ? 'Resolve Secretariat' : 'Application Under Review',
              allocatedCountry: secApproved ? (secRow.position || 'Secretariat Role') : 'Pending Secretariat Approval',
              roleType: 'SECRETARIAT',
              isApproved: secApproved,
            },
          });
        }

        // 1D. Executive Board Applications (STRICT: NEVER issue Gate Pass until Accepted/Approved!)
        const { data: ebRow } = await supabase
          .from('eb_applications')
          .select('*')
          .ilike('email', email)
          .limit(1)
          .maybeSingle();

        if (ebRow) {
          const ebStatusLower = String(ebRow.status || '').toLowerCase().trim();
          const ebApproved = ebStatusLower === 'accepted' || ebStatusLower === 'approved' || ebStatusLower === 'appointed';
          return NextResponse.json({
            found: true,
            delegate: {
              ...ebRow,
              id: ebRow.id,
              regId: ebRow.app_id || `RM-EB-${String(ebRow.id).slice(0, 4).toUpperCase()}`,
              delegateId: ebRow.app_id || `RM-EB-${String(ebRow.id).slice(0, 4).toUpperCase()}`,
              fullName: ebRow.full_name || 'EB Applicant',
              email: ebRow.email || email,
              institution: ebRow.institute || 'Executive Board',
              status: ebRow.status || 'Pending Review',
              paymentStatus: ebApproved ? 'VERIFIED' : 'PENDING_VERIFICATION',
              paymentUTR: ebApproved ? 'EB-APPOINTED' : 'EB-UNDER-REVIEW',
              allocatedCommittee: ebApproved ? (ebRow.allocated_committee || ebRow.committees || 'Executive Board') : 'Application Under Review',
              allocatedCountry: ebApproved ? (ebRow.allocated_role || ebRow.role_preference || 'Executive Board Member') : 'Not Final · Pending Selection',
              roleType: 'EB',
              isApproved: ebApproved,
            },
          });
        }

        // 1E. Delegation Applications (by advisor/head email)
        let teamRow = null;
        try {
          const res = await supabase.from('delegations').select('*').ilike('adviser_email', email).limit(1).maybeSingle();
          teamRow = res.data;
        } catch (_) {}

        if (!teamRow) {
          try {
            const res = await supabase.from('delegation_applications').select('*').ilike('advisor_email', email).limit(1).maybeSingle();
            teamRow = res.data;
          } catch (_) {}
        }

        if (teamRow) {
          return NextResponse.json({
            found: true,
            delegate: {
              ...teamRow,
              id: teamRow.id,
              regId: teamRow.delegation_id || `RM26-DEL-${String(teamRow.id).slice(0, 4).toUpperCase()}`,
              delegateId: teamRow.delegation_id || `RM26-DEL-${String(teamRow.id).slice(0, 4).toUpperCase()}`,
              fullName: teamRow.head_delegate_name || teamRow.advisor_name || 'Delegation Head',
              email: teamRow.adviser_email || teamRow.advisor_email || email,
              institution: teamRow.inst_name || teamRow.institution_name || 'Delegation',
              status: teamRow.status || 'Pending',
              paymentStatus:
                String(teamRow.payment_status || '').toUpperCase() === 'VERIFIED'
                  ? 'VERIFIED'
                  : 'PENDING_VERIFICATION',
              paymentUTR: teamRow.payment_utr || '',
              allocatedCommittee: 'School Delegation',
              allocatedCountry: `${teamRow.size || teamRow.delegate_count || 6} Delegates`,
              roleType: 'DELEGATION',
            },
          });
        }

        // 1F. Socials Applications
        const { data: socRow } = await supabase
          .from('socials_applications')
          .select('*')
          .ilike('email', email)
          .limit(1)
          .maybeSingle();

        if (socRow) {
          return NextResponse.json({
            found: true,
            delegate: {
              ...socRow,
              id: socRow.id,
              regId: socRow.app_id || socRow.id,
              delegateId: socRow.app_id || socRow.id,
              fullName: socRow.full_name || 'Socials Attendee',
              email: socRow.email || email,
              institution: socRow.school || 'Socials Pass',
              status: socRow.status || 'Confirmed',
              paymentStatus: socRow.payment_utr ? 'VERIFIED' : 'PENDING_VERIFICATION',
              paymentUTR: socRow.payment_utr || 'SOCIALS-UPI',
              allocatedCommittee: 'Socials Night',
              allocatedCountry: 'Attendee Pass',
              roleType: 'SOCIALS',
            },
          });
        }
      } catch (supaErr) {
        console.warn('[API /api/delegate] Supabase query notice:', supaErr.message);
      }
    }

    // 2. Fallback to Google Apps Script
    if (email) {
      const targetUrl = `${APPS_SCRIPT_URL}?action=GET_DELEGATE&email=${encodeURIComponent(email)}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'Accept': 'application/json' },
      });

      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    }

    return NextResponse.json({ found: false, message: 'Delegate record not found' });
  } catch (err) {
    return NextResponse.json({ found: false, message: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const rl = enforceRateLimit(request, { keyPrefix: 'delegate_post', limit: 25, windowMs: 60_000 });
  if (rl) return rl;
  try {
    const body = await request.json();
    const email = (body.email || '').trim().toLowerCase();
    const regId = (body.regId || body.delegateId || body.id || '').trim();

    // DELEGATE REALLOCATION REQUEST (Subject to Secretariat discretion — may be declined or cancelled)
    if (body.action === 'REQUEST_REALLOCATION') {
      const requestedCommittee = String(body.requestedCommittee || '').trim();
      const requestedPortfolio = String(body.requestedPortfolio || '').trim();
      const reason = String(body.reason || '').trim();
      const currentCommittee = String(body.currentCommittee || '').trim();
      const currentPortfolio = String(body.currentPortfolio || '').trim();
      const fullName = String(body.fullName || 'Delegate').trim();

      if (!email || !requestedCommittee || !reason) {
        return NextResponse.json(
          { success: false, message: 'Requested committee and reason are required.' },
          { status: 400 }
        );
      }

      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const noteLine = `[REALLOCATION REQUEST ${stamp} UTC] Requested: ${requestedCommittee}${requestedPortfolio ? ` (${requestedPortfolio})` : ''} | Current: ${currentCommittee || 'Unassigned'}${currentPortfolio ? ` (${currentPortfolio})` : ''} | Reason: ${reason}`;

      if (supabase) {
        try {
          const { data: existing } = await supabase
            .from('delegate_applications')
            .select('id, additional_info')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();

          if (existing?.id) {
            const combinedInfo = existing.additional_info
              ? `${existing.additional_info}\n${noteLine}`
              : noteLine;
            await supabase
              .from('delegate_applications')
              .update({ additional_info: combinedInfo, updated_at: new Date().toISOString() })
              .eq('id', existing.id);
          }

          // Also store structured entry in system_settings.committee_documents.__reallocationRequests for the Admin Panel
          const { data: sysRow } = await supabase
            .from('system_settings')
            .select('committee_documents')
            .eq('id', 'global')
            .maybeSingle();
          const docs = (sysRow?.committee_documents && typeof sysRow.committee_documents === 'object')
            ? { ...sysRow.committee_documents }
            : {};
          const prevReqs = Array.isArray(docs.__reallocationRequests) ? [...docs.__reallocationRequests] : [];
          prevReqs.unshift({
            id: `REALLOC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
            regId: regId || '',
            fullName,
            email,
            currentCommittee: currentCommittee || 'Unassigned',
            currentPortfolio: currentPortfolio || '',
            requestedCommittee,
            requestedPortfolio: requestedPortfolio || '',
            reason,
            status: 'PENDING',
            createdAt: new Date().toISOString(),
          });
          docs.__reallocationRequests = prevReqs.slice(0, 300);
          await supabase
            .from('system_settings')
            .update({ committee_documents: docs })
            .eq('id', 'global');
        } catch (dbErr) {
          console.warn('[delegate] reallocation DB update notice:', dbErr?.message);
        }
      }

      await Promise.allSettled([
        sendTransactionalEmail({
          to: RESOLVE_CC_EMAIL,
          name: 'Resolve MUN Secretariat',
          subject: `Reallocation Request [${regId || email}] — ${fullName} → ${requestedCommittee}`,
          eyebrow: 'Delegate Reallocation Request',
          title: `${fullName} Requested Reallocation`,
          text:
            `Delegate: ${fullName} (${regId || 'N/A'})\nEmail: ${email}\nCurrent Allotment: ${currentCommittee || 'Unassigned'} (${currentPortfolio || '—'})\nRequested Committee: ${requestedCommittee}\nRequested Portfolio: ${requestedPortfolio || 'Any available'}\nReason: ${reason}\n\nReview and update in the Admin Panel if approved.`,
          ctaLabel: 'Open Admin Console',
          ctaUrl: 'https://resolvemun.in/admin',
          highlightBox: {
            label: `${regId || email}`,
            value: `${currentCommittee || 'Unassigned'} → ${requestedCommittee}${requestedPortfolio ? ` (${requestedPortfolio})` : ''}`,
          },
        }),
        sendTransactionalEmail({
          to: email,
          name: fullName,
          subject: `Reallocation Request Logged [${regId || 'Resolve MUN 2.0'}]`,
          eyebrow: 'Reallocation Request · Under Review',
          title: 'Your Reallocation Request Has Been Logged',
          text:
            `We have logged your reallocation request for Resolve MUN 2.0.\n\nCurrent Allotment: ${currentCommittee || 'Pending'} (${currentPortfolio || '—'})\nRequested Committee: ${requestedCommittee}${requestedPortfolio ? ` (${requestedPortfolio})` : ''}\n\nIMPORTANT DISCLAIMER: Submitting a reallocation request does not guarantee approval. Reallocation depends strictly on seat availability and Secretariat discretion — your request may be declined or cancelled without notice, and your current allotment remains valid until officially changed.\n\nResolve MUN 2.0 Secretariat`,
          ctaLabel: 'Open Delegate Dashboard',
          ctaUrl: 'https://resolvemun.in/dashboard',
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: 'Reallocation request submitted. Note: approval is subject to seat availability and may be cancelled at Secretariat discretion.',
      });
    }

    // SELF-SERVE ACCOUNT & DATA DELETION (Requires explicit confirmation phrase)
    if (body.action === 'DELETE_MY_ACCOUNT') {
      const phrase = String(body.confirmPhrase || '').trim().toUpperCase();
      if (phrase !== 'DELETE MY ACCOUNT') {
        return NextResponse.json(
          { success: false, message: 'Confirmation phrase mismatch.' },
          { status: 400 }
        );
      }
      if (!email) {
        return NextResponse.json(
          { success: false, message: 'Account email is required.' },
          { status: 400 }
        );
      }

      if (supabase) {
        const purges = [
          supabase.from('delegates').delete().ilike('email', email),
          supabase.from('delegate_applications').delete().ilike('email', email),
          supabase.from('oc_applications').delete().ilike('email', email),
          supabase.from('secretariat_applications').delete().ilike('email', email),
          supabase.from('eb_applications').delete().ilike('email', email),
          supabase.from('socials_passes').delete().ilike('email', email),
          supabase.from('delegations').delete().ilike('adviser_email', email),
          supabase.from('delegations').delete().ilike('email', email),
          supabase.from('registered_users').delete().ilike('email', email),
          supabase.from('profiles').delete().ilike('email', email),
          supabase.from('secretariat_roster').delete().ilike('email', email),
          supabase.from('draft_leads').delete().ilike('email', email),
          supabase.from('referral_coupons').delete().ilike('delegate_email', email),
        ];
        await Promise.allSettled(purges);
      }

      return NextResponse.json({
        success: true,
        deleted: true,
        message: 'Account and all associated conference records permanently deleted.',
      });
    }

    if (!email && !regId) {
      return NextResponse.json({ success: false, message: 'Email or registration ID required' }, { status: 400 });
    }

    // Build schema-exact payload matching live Supabase `delegate_applications` columns
    const updatePayload = { updated_at: new Date().toISOString() };

    if (body.fullName || body.name) {
      updatePayload.name = (body.fullName || body.name).trim();
    }
    if (body.phone !== undefined) {
      updatePayload.phone = String(body.phone || '').trim();
    }
    if (body.institution || body.school || body.institute) {
      updatePayload.institute = (body.institution || body.school || body.institute).trim();
    }
    if (body.grade !== undefined) {
      updatePayload.grade = body.grade;
    }
    if (body.dob !== undefined) {
      updatePayload.dob = String(body.dob || '').trim();
    }
    if (body.address !== undefined) {
      updatePayload.address = String(body.address || '').trim();
    }
    if (body.transport !== undefined) {
      updatePayload.transport = body.transport;
    }
    if (body.experience !== undefined || body.munExperience !== undefined) {
      updatePayload.experience = String(body.experience ?? body.munExperience ?? '').trim();
    }
    if (body.emergencyName !== undefined || body.emergency_name !== undefined) {
      updatePayload.emergency_name = String(body.emergencyName ?? body.emergency_name ?? '').trim();
    }
    if (body.emergencyPhone !== undefined || body.emergency_phone !== undefined) {
      const emgPh = String(body.emergencyPhone ?? body.emergency_phone ?? '').trim();
      const delPh = String(body.phone ?? '').trim();
      const cleanEmg = emgPh.replace(/\D/g, '').slice(-10);
      const cleanDel = delPh.replace(/\D/g, '').slice(-10);
      if (cleanEmg && cleanDel && cleanEmg === cleanDel) {
        return NextResponse.json(
          { success: false, message: "Parent / Emergency number cannot be the same as the delegate's phone number." },
          { status: 400 }
        );
      }
      updatePayload.emergency_phone = emgPh;
    }

    // Committee preferences (Editable freely until allocated)
    let currentRow = null;
    if (supabase) {
      try {
        const uuidRx = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const bodyId = String(body.id || '').trim();
        const isBodyUuid = uuidRx.test(bodyId);
        const isRegUuid = uuidRx.test(regId);
        let findQ = supabase.from('delegate_applications').select('*');
        if (isBodyUuid) findQ = findQ.eq('id', bodyId);
        else if (email) findQ = findQ.ilike('email', email);
        else if (isRegUuid) findQ = findQ.eq('id', regId);
        else if (regId) findQ = findQ.eq('reg_id', regId);
        const { data: existing } = await findQ.limit(1).maybeSingle();
        currentRow = existing || null;
      } catch (_) {}
    }

    if (!currentRow) {
      return NextResponse.json(
        { success: false, message: 'Could not find your delegate registration record to update.' },
        { status: 404 }
      );
    }

    const currentPrefCount = Number(currentRow?.preferences_updated_count || 0);
    const isAlreadyAllocated = Boolean(String(currentRow?.allocated_committee || '').trim());

    const isChangingPrefs =
      currentRow &&
      ((body.pref1_committee !== undefined && String(body.pref1_committee || '') !== String(currentRow.pref1_committee || '')) ||
        (body.pref1_country !== undefined && String(body.pref1_country || '').trim() !== String(currentRow.pref1_country || '').trim()) ||
        (body.pref2_committee !== undefined && String(body.pref2_committee || '') !== String(currentRow.pref2_committee || '')) ||
        (body.pref2_country !== undefined && String(body.pref2_country || '').trim() !== String(currentRow.pref2_country || '').trim()) ||
        (body.pref3_committee !== undefined && String(body.pref3_committee || '') !== String(currentRow.pref3_committee || '')) ||
        (body.pref3_country !== undefined && String(body.pref3_country || '').trim() !== String(currentRow.pref3_country || '').trim()));

    if (isChangingPrefs && isAlreadyAllocated) {
      return NextResponse.json(
        {
          success: false,
          preferencesLocked: true,
          message: 'Your committee has already been allotted. Use "Request Reallocation" on your dashboard to request a change.',
        },
        { status: 403 }
      );
    }

    if (isChangingPrefs) {
      const nextPrefs = [
        String(body.pref1_committee ?? currentRow?.pref1_committee ?? '').trim().toUpperCase(),
        String(body.pref2_committee ?? currentRow?.pref2_committee ?? '').trim().toUpperCase(),
        String(body.pref3_committee ?? currentRow?.pref3_committee ?? '').trim().toUpperCase(),
      ].filter(Boolean);
      if (nextPrefs.length >= 2 && new Set(nextPrefs).size < nextPrefs.length) {
        return NextResponse.json(
          {
            success: false,
            message: 'Please select 3 distinct committees — duplicate committee preferences are not allowed.',
          },
          { status: 400 }
        );
      }
    }

    if (!isAlreadyAllocated) {
      if (body.pref1_committee !== undefined) updatePayload.pref1_committee = body.pref1_committee;
      if (body.pref1_country !== undefined) updatePayload.pref1_country = String(body.pref1_country || '').trim();
      if (body.pref2_committee !== undefined) updatePayload.pref2_committee = body.pref2_committee;
      if (body.pref2_country !== undefined) updatePayload.pref2_country = String(body.pref2_country || '').trim();
      if (body.pref3_committee !== undefined) updatePayload.pref3_committee = body.pref3_committee;
      if (body.pref3_country !== undefined) updatePayload.pref3_country = String(body.pref3_country || '').trim();
      if (isChangingPrefs) {
        updatePayload.preferences_updated_count = currentPrefCount + 1;
      }
    }

    // 1. Update underlying `delegate_applications` table directly (which backs the `delegates` view)
    if (supabase && Object.keys(updatePayload).length > 1) {
      try {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(regId);
        let q = supabase.from('delegate_applications').update(updatePayload);
        if (currentRow?.id) {
          q = q.eq('id', currentRow.id);
        } else if (email) {
          q = q.ilike('email', email);
        } else if (isUuid) {
          q = q.eq('id', regId);
        } else if (regId) {
          q = q.eq('reg_id', regId);
        }
        const { error: sbErr } = await q;
        if (sbErr) {
          console.error('[API /api/delegate POST] Supabase update error:', sbErr.message);
          return NextResponse.json(
            { success: false, message: `Could not save changes: ${sbErr.message}` },
            { status: 500 }
          );
        }
      } catch (sbErr) {
        console.warn('[API /api/delegate POST] Supabase update notice:', sbErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      preferencesUpdatedCount: isChangingPrefs ? currentPrefCount + 1 : currentPrefCount,
      preferencesLocked: isAlreadyAllocated,
      message: isChangingPrefs
        ? 'Preferences updated successfully.'
        : 'Delegate details updated successfully.',
      updated: updatePayload,
    });
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
