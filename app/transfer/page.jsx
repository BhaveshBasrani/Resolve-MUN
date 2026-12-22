"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { auth, onAuthStateChanged } from "@/lib/firebase";
import Footer from "@/components/Footer";
import {
  ArrowRightLeft,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldAlert,
  FileText,
  AlertCircle,
} from "lucide-react";

const REGISTRATION_MODES = [
  {
    id: "Individual Delegate (Resolve MUN)",
    title: "Individual Delegate",
    subtitle: "Registered directly on resolvemun.in",
    badge: "Standard Pass",
    note: "Full allocation transfer upon Secretariat approval. Transport option (if opted) is reviewed during approval.",
  },
  {
    id: "Lumen MUN Delegate (Acquired Pass)",
    title: "Lumen MUN Delegate",
    subtitle: "Transferred from Acquired Lumen MUN",
    badge: "No Bus Transport",
    note: "Eligible for pass transfer upon Secretariat approval. Per Lumen MUN acquisition policy, conference bus transport is not included.",
  },
  {
    id: "School / Institutional Delegation (8+)",
    title: "School / Institutional Delegation",
    subtitle: "Part of an 8+ school or college delegation",
    badge: "Advisor Sign-off",
    note: "Requires written confirmation from your Faculty Advisor or Head Delegate before reassigning the seat.",
  },
  {
    id: "Organizing Committee (OC)",
    title: "Organizing Committee (OC)",
    subtitle: "OC Pass (₹1,500 / ₹1,000 / ₹750)",
    badge: "Dept. Head Clearance",
    note: "Subject to Department Head & Secretariat clearance. OC fee plans remain non-refundable.",
  },
];

const COMMITTEES = ["UNCSW", "UNHRC", "DISEC", "Lok Sabha", "Marvel", "IFI"];

const STEPS = [
  { num: 1, label: "Pass Type" },
  { num: 2, label: "Current Holder" },
  { num: 3, label: "New Delegate" },
  { num: 4, label: "Review" },
];

const INPUT_CLS =
  "w-full h-10 px-3.5 rounded-xl bg-white/[0.04] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:border-white/45 focus:bg-white/[0.06] focus:outline-none transition-colors";
const LABEL_CLS = "block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5";

export default function AllocationTransferPage() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [submittedId, setSubmittedId] = useState("");

  const [form, setForm] = useState({
    registrationMode: REGISTRATION_MODES[0].id,
    sellerName: "",
    sellerEmail: "",
    sellerPhone: "",
    sellerRegId: "",
    currentAllocation: "",
    transferReason: "",
    agreedAmount: "",
    buyerName: "",
    buyerEmail: "",
    buyerPhone: "",
    buyerEmergencyName: "",
    buyerEmergencyPhone: "",
    buyerSchool: "",
    buyerGrade: "",
    buyerDob: "",
    buyerAddress: "",
    buyerTransport: "No",
    buyerPref1: "DISEC",
    buyerPref2: "UNHRC",
    buyerPref3: "Lok Sabha",
    acceptPolicy: false,
  });

  const isLumen = form.registrationMode.toLowerCase().includes("lumen");
  const selectedModeObj =
    REGISTRATION_MODES.find((m) => m.id === form.registrationMode) || REGISTRATION_MODES[0];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u?.email) {
        setForm((prev) => ({
          ...prev,
          sellerName: prev.sellerName || u.displayName || "",
          sellerEmail: prev.sellerEmail || u.email || "",
        }));
        fetch(`/api/delegate/?email=${encodeURIComponent(u.email)}`, { cache: "no-store" })
          .then((r) => r.json())
          .then((d) => {
            const del = d?.delegate;
            if (del) {
              const alloc = [
                del.allocated_committee || del.allocatedCommittee,
                del.allocated_country || del.allocatedCountry,
              ]
                .filter(Boolean)
                .join(" — ");
              setForm((prev) => ({
                ...prev,
                sellerName: prev.sellerName || del.full_name || del.name || u.displayName || "",
                sellerPhone: prev.sellerPhone || del.phone || "",
                sellerRegId: prev.sellerRegId || del.reg_id || del.regId || "",
                currentAllocation: prev.currentAllocation || alloc || "",
              }));
            }
          })
          .catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  const update = (patch) => {
    setFeedback({ type: "", text: "" });
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const validateStep = (targetStep) => {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (targetStep === 2) {
      if (!form.sellerName.trim() || !form.sellerEmail.trim() || !form.sellerRegId.trim() || !form.transferReason.trim()) {
        return "Please fill in your full name, registered email, Registration ID, and reason for transfer.";
      }
      if (!emailRe.test(form.sellerEmail.trim())) {
        return "Please enter a valid registered email address.";
      }
      const cleanSellerPh = String(form.sellerPhone || "").replace(/\D/g, "").slice(-10);
      if (!/^[6-9]\d{9}$/.test(cleanSellerPh)) {
        return "Please enter a valid 10-digit Indian WhatsApp number for yourself.";
      }
    }
    if (targetStep === 3) {
      if (
        !form.buyerName.trim() ||
        !form.buyerEmail.trim() ||
        !form.buyerSchool.trim() ||
        !form.buyerEmergencyName.trim()
      ) {
        return "Please complete the incoming delegate's name, email, school/college, and parent/guardian name.";
      }
      if (!emailRe.test(form.buyerEmail.trim())) {
        return "Please enter a valid email address for the incoming delegate.";
      }
      if (form.sellerEmail.trim().toLowerCase() === form.buyerEmail.trim().toLowerCase()) {
        return "Incoming delegate email cannot be the same as your own registered email.";
      }
      const cleanBuyerPh = String(form.buyerPhone || "").replace(/\D/g, "").slice(-10);
      const cleanBuyerEmg = String(form.buyerEmergencyPhone || "").replace(/\D/g, "").slice(-10);
      if (!/^[6-9]\d{9}$/.test(cleanBuyerPh) || !/^[6-9]\d{9}$/.test(cleanBuyerEmg)) {
        return "Please enter valid 10-digit Indian mobile numbers for the incoming delegate and their parent/guardian.";
      }
      if (cleanBuyerPh === cleanBuyerEmg) {
        return "Parent / Emergency phone cannot be the same as the incoming delegate's own phone number.";
      }
      const prefs = [form.buyerPref1, form.buyerPref2, form.buyerPref3].filter(Boolean);
      if (prefs.length < 3 || new Set(prefs).size < 3) {
        return "Please pick 3 different committees for the incoming delegate's preferences.";
      }
    }
    return "";
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setFeedback({ type: "error", text: err });
      return;
    }
    setFeedback({ type: "", text: "" });
    setStep((s) => Math.min(4, s + 1));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setFeedback({ type: "", text: "" });
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    const err2 = validateStep(2);
    if (err2) {
      setStep(2);
      setFeedback({ type: "error", text: err2 });
      return;
    }
    const err3 = validateStep(3);
    if (err3) {
      setStep(3);
      setFeedback({ type: "error", text: err3 });
      return;
    }
    if (!form.acceptPolicy) {
      setFeedback({
        type: "error",
        text: "Please accept the Mandatory Pre-Approval & No-Refund Declaration before submitting.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/transfer/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          buyerTransport: isLumen ? "No (Lumen Policy — No Transport)" : form.buyerTransport,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setFeedback({ type: "error", text: json.message || "Could not submit transfer request." });
      } else {
        setSubmittedId(json.requestId || "RM-TRF");
        setFeedback({ type: "success", text: json.message });
      }
    } catch (_) {
      setFeedback({ type: "error", text: "Network error while submitting transfer application." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] text-white font-sans flex flex-col justify-between antialiased selection:bg-white selection:text-black">
      {/* Minimal Glass Header */}
      <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-black/85 backdrop-blur-md">
        <div className="max-w-2xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 !no-underline shrink-0">
            <img src="/images/Logo.svg" alt="Resolve MUN" className="w-5 h-5 object-contain" />
            <span
              className="text-base tracking-[0.12em] text-white font-bold pt-0.5"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              RESOLVE MUN 2.0
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/terms?tab=refunds"
              className="h-8 px-3 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-300 hover:text-white hover:border-white/25 inline-flex items-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Policy</span>
            </Link>
            <Link
              href="/dashboard"
              className="h-8 px-3 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-300 hover:text-white hover:border-white/25 inline-flex items-center transition"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Centered Registration-Modal Style Container */}
        <div className="relative rounded-2xl border border-white/[0.12] bg-gradient-to-b from-[#0d0d13] to-[#08080c] shadow-[0_24px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
          {/* Top Modal Header */}
          <div className="px-5 sm:px-7 pt-6 pb-5 border-b border-white/[0.08]">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-purple-300/90">
                <ArrowRightLeft className="w-3.5 h-3.5 text-purple-400" />
                Pass Transfer Request
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Private &amp; Confidential
              </span>
            </div>
            <h1
              className="m-0 text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white"
              style={{ fontFamily: "'Oswald', sans-serif" }}
            >
              Transfer Your Pass
            </h1>
            <p className="m-0 text-xs text-zinc-400 mt-1.5 leading-relaxed">
              Registrations are non-refundable, but you can transfer your pass to another student with Secretariat pre-approval (submit by <strong className="text-zinc-200">23 Dec 2026</strong>).
            </p>

            {/* 4-Step Wizard Progress Indicator */}
            {!submittedId && (
              <div className="mt-5 grid grid-cols-4 gap-2">
                {STEPS.map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num < step) {
                          setFeedback({ type: "", text: "" });
                          setStep(s.num);
                        }
                      }}
                      className={`text-left group ${s.num < step ? "cursor-pointer" : "cursor-default"}`}
                    >
                      <div
                        className={`h-1 rounded-full transition-all ${
                          done
                            ? "bg-emerald-400"
                            : active
                            ? "bg-white"
                            : "bg-white/12"
                        }`}
                      />
                      <div className="mt-1.5 flex items-center gap-1">
                        <span
                          className={`text-[10px] font-mono ${
                            done
                              ? "text-emerald-400"
                              : active
                              ? "text-white font-semibold"
                              : "text-zinc-500"
                          }`}
                        >
                          0{s.num}
                        </span>
                        <span
                          className={`text-[10px] truncate ${
                            active ? "text-zinc-200 font-medium" : "text-zinc-500"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-7">
            {submittedId ? (
              <div className="py-4 text-center space-y-5">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/35 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                    Request Logged · {submittedId}
                  </span>
                  <h2 className="m-0 text-xl font-bold text-white">
                    Transfer Request Submitted
                  </h2>
                  <p className="m-0 text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                    Confirmation emails have been sent to <strong className="text-white">{form.sellerEmail}</strong> and <strong className="text-white">{form.buyerEmail}</strong>. Wait for official Secretariat approval before completing any handover.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <Link
                    href="/dashboard"
                    className="h-10 px-5 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-wider hover:bg-zinc-200 inline-flex items-center gap-1.5 transition"
                  >
                    <span>Open Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/"
                    className="h-10 px-5 rounded-xl border border-white/15 bg-white/[0.03] text-xs text-zinc-300 hover:text-white inline-flex items-center transition"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {feedback.text && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      feedback.type === "error"
                        ? "border-red-500/40 bg-red-500/10 text-red-300"
                        : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* STEP 1: PASS TYPE */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.05] p-3.5 flex items-start gap-2.5 text-xs text-zinc-300 leading-relaxed">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-white">Do not exchange money yet.</strong> Unauthorized swaps without Secretariat approval void both passes at check-in.
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <span className={LABEL_CLS}>Select Your Registration Type</span>
                      {REGISTRATION_MODES.map((m) => {
                        const active = form.registrationMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => update({ registrationMode: m.id })}
                            className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? "border-white/50 bg-white/[0.07] shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
                                : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-white">{m.title}</span>
                              <span
                                className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                                  active
                                    ? "bg-white text-black font-bold"
                                    : "bg-white/[0.06] text-zinc-400"
                                }`}
                              >
                                {m.badge}
                              </span>
                            </div>
                            <p className="m-0 text-xs text-zinc-400 mt-1">{m.subtitle}</p>
                            <p className="m-0 text-[11px] text-zinc-500 mt-2 leading-relaxed">
                              {m.note}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STEP 2: CURRENT PASS HOLDER */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className={LABEL_CLS}>Your Full Name *</label>
                        <input
                          type="text"
                          value={form.sellerName}
                          onChange={(e) => update({ sellerName: e.target.value })}
                          placeholder="Name on your current pass"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Registered Email *</label>
                        <input
                          type="email"
                          value={form.sellerEmail}
                          onChange={(e) => update({ sellerEmail: e.target.value })}
                          placeholder="you@example.com"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Your WhatsApp Number *</label>
                        <input
                          type="tel"
                          value={form.sellerPhone}
                          onChange={(e) => update({ sellerPhone: e.target.value })}
                          placeholder="10-digit mobile number"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Registration ID *</label>
                        <input
                          type="text"
                          value={form.sellerRegId}
                          onChange={(e) => update({ sellerRegId: e.target.value.toUpperCase() })}
                          placeholder="e.g. RM-4821"
                          className={`${INPUT_CLS} font-mono uppercase`}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Current Allocation (Optional)</label>
                        <input
                          type="text"
                          value={form.currentAllocation}
                          onChange={(e) => update({ currentAllocation: e.target.value })}
                          placeholder="e.g. DISEC — USA (or Unallocated)"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Private Settlement Amount (Optional)</label>
                        <input
                          type="text"
                          value={form.agreedAmount}
                          onChange={(e) => update({ agreedAmount: e.target.value })}
                          placeholder="e.g. ₹2,100 or Free"
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLS}>Reason for Transfer *</label>
                      <textarea
                        rows={3}
                        value={form.transferReason}
                        onChange={(e) => update({ transferReason: e.target.value })}
                        placeholder="Briefly share why you cannot attend..."
                        className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:border-white/45 focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 3: INCOMING DELEGATE */}
                {step === 3 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className={LABEL_CLS}>Incoming Delegate Full Name *</label>
                        <input
                          type="text"
                          value={form.buyerName}
                          onChange={(e) => update({ buyerName: e.target.value })}
                          placeholder="Full name for ID & certificate"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Incoming Delegate Email *</label>
                        <input
                          type="email"
                          value={form.buyerEmail}
                          onChange={(e) => update({ buyerEmail: e.target.value })}
                          placeholder="newdelegate@example.com"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Delegate WhatsApp *</label>
                        <input
                          type="tel"
                          value={form.buyerPhone}
                          onChange={(e) => update({ buyerPhone: e.target.value })}
                          placeholder="10-digit mobile number"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>School / College *</label>
                        <input
                          type="text"
                          value={form.buyerSchool}
                          onChange={(e) => update({ buyerSchool: e.target.value })}
                          placeholder="School or institution name"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Parent / Guardian Name *</label>
                        <input
                          type="text"
                          value={form.buyerEmergencyName}
                          onChange={(e) => update({ buyerEmergencyName: e.target.value })}
                          placeholder="Parent / Guardian full name"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Parent / Emergency Phone *</label>
                        <input
                          type="tel"
                          value={form.buyerEmergencyPhone}
                          onChange={(e) => update({ buyerEmergencyPhone: e.target.value })}
                          placeholder="Must differ from delegate phone"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Grade / Year</label>
                        <input
                          type="text"
                          value={form.buyerGrade}
                          onChange={(e) => update({ buyerGrade: e.target.value })}
                          placeholder="e.g. 10th / 12th / UG"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Date of Birth</label>
                        <input
                          type="date"
                          value={form.buyerDob}
                          onChange={(e) => update({ buyerDob: e.target.value })}
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className={LABEL_CLS}>Residential Address</label>
                        <input
                          type="text"
                          value={form.buyerAddress}
                          onChange={(e) => update({ buyerAddress: e.target.value })}
                          placeholder="Area, City, Pincode"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Bus Transport Needed?</label>
                        {isLumen ? (
                          <div className="h-10 px-3.5 rounded-xl bg-white/[0.02] border border-white/10 text-xs text-zinc-400 flex items-center">
                            Not Included (Lumen Pass Policy)
                          </div>
                        ) : (
                          <select
                            value={form.buyerTransport}
                            onChange={(e) => update({ buyerTransport: e.target.value })}
                            className={`${INPUT_CLS} bg-[#111116]`}
                          >
                            <option value="No">No — Self Commute</option>
                            <option value="Yes">Yes — Bus Transport (if on original pass)</option>
                          </select>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.08]">
                      <div className="flex items-center justify-between mb-2">
                        <span className={LABEL_CLS + " !mb-0"}>
                          3 Distinct Committee Preferences *
                        </span>
                        <Link
                          href="/matrix"
                          target="_blank"
                          className="text-[11px] font-mono text-emerald-400 hover:underline"
                        >
                          View Open Portfolios →
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[
                          { key: "buyerPref1", label: "1st Preference" },
                          { key: "buyerPref2", label: "2nd Preference" },
                          { key: "buyerPref3", label: "3rd Preference" },
                        ].map((p) => (
                          <div key={p.key}>
                            <span className="block text-[10px] font-mono text-zinc-500 mb-1">
                              {p.label}
                            </span>
                            <select
                              value={form[p.key]}
                              onChange={(e) => update({ [p.key]: e.target.value })}
                              className={`${INPUT_CLS} bg-[#111116]`}
                            >
                              {COMMITTEES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: REVIEW & SUBMIT */}
                {step === 4 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-white/10 bg-black/50 divide-y divide-white/[0.08] text-xs">
                      <div className="p-3.5 flex items-center justify-between gap-3">
                        <span className="text-zinc-500 font-mono text-[10px] uppercase">Pass Type</span>
                        <span className="text-white font-semibold">{selectedModeObj.title}</span>
                      </div>
                      <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                            From (Current Holder)
                          </span>
                          <div className="text-white font-semibold">{form.sellerName}</div>
                          <div className="text-zinc-400">{form.sellerEmail}</div>
                          <div className="text-zinc-500 font-mono text-[11px] mt-0.5">
                            {form.sellerRegId} · {form.sellerPhone}
                          </div>
                        </div>
                        <div className="sm:border-l sm:border-white/[0.08] sm:pl-3">
                          <span className="block text-[10px] font-mono uppercase text-zinc-500 mb-1">
                            To (New Delegate)
                          </span>
                          <div className="text-white font-semibold">{form.buyerName}</div>
                          <div className="text-zinc-400">{form.buyerEmail}</div>
                          <div className="text-zinc-500 text-[11px] mt-0.5">
                            {form.buyerSchool} · {form.buyerPhone}
                          </div>
                        </div>
                      </div>
                      <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-zinc-500 font-mono text-[10px] uppercase">
                          New Preferences
                        </span>
                        <span className="text-zinc-200 font-mono text-[11px]">
                          1. {form.buyerPref1} · 2. {form.buyerPref2} · 3. {form.buyerPref3}
                        </span>
                      </div>
                    </div>

                    <label className="flex items-start gap-3 p-3.5 rounded-xl border border-white/12 bg-white/[0.02] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.acceptPolicy}
                        onChange={(e) => update({ acceptPolicy: e.target.checked })}
                        className="mt-0.5 rounded border-white/25 bg-black shrink-0"
                      />
                      <span className="text-xs text-zinc-300 leading-relaxed">
                        I understand that all fees are <strong className="text-white">strictly non-refundable</strong>, this transfer is only valid after <strong className="text-white">written Secretariat approval</strong>, and unauthorized swaps void both passes at the gate.
                      </span>
                    </label>
                  </div>
                )}

                {/* Wizard Navigation Footer */}
                <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={submitting}
                      className="h-10 px-4 rounded-xl border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <Link
                      href="/"
                      className="h-10 px-4 rounded-xl border border-white/12 text-xs text-zinc-400 hover:text-white inline-flex items-center transition"
                    >
                      Cancel
                    </Link>
                  )}

                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-10 px-5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-10 px-6 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-50 text-black text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{submitting ? "Submitting..." : "Submit Transfer Request"}</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
