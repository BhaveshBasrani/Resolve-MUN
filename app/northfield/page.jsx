"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
  syncUserToBackend,
  fetchSystemSettingsCached,
} from "@/lib/firebase";
import { uploadFileToSupabase } from "@/lib/supabase";
import Footer from "@/components/Footer";
import {
  CheckCircle2,
  ArrowRight,
  LogOut,
  Pencil,
  ShieldCheck,
  FileText,
  Download,
  Upload,
  Clock,
  Copy,
  Check,
  Smartphone,
  ExternalLink,
  AlertCircle,
} from "lucide-react";

const NORTHFIELD_FEE = 1800;
const NORTHFIELD_SCHOOL = "Northfield International School";

const COMMITTEES = [
  "UNCSW",
  "UNHRC",
  "DISEC",
  "Lok Sabha",
  "Marvel",
  "IFI",
];

const GRADES = [
  "6th",
  "7th",
  "8th",
  "9th",
  "10th",
  "11th",
  "12th",
  "Other",
];

const INPUT_CLS =
  "w-full h-10 px-3 rounded-lg bg-white/[0.04] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:border-white/45 focus:outline-none transition-colors";
const LABEL_CLS = "block text-[11px] text-zinc-400 mb-1";

export default function NorthfieldRegistrationPage() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [liabilityUrl, setLiabilityUrl] = useState("/liability");
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofFileName, setProofFileName] = useState("");
  const [proofBase64, setProofBase64] = useState("");
  const [upiId, setUpiId] = useState("9618768589@nyes");
  const [upiPayee, setUpiPayee] = useState("Nukala Sai Teja");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    grade: "9th",
    dob: "",
    address: "",
    emergencyName: "",
    emergencyPhone: "",
    experience: "",
    pref1Committee: "DISEC",
    pref1Country: "",
    pref2Committee: "UNHRC",
    pref2Country: "",
    pref3Committee: "UNCSW",
    pref3Country: "",
    paymentUtr: "",
    paymentScreenshotUrl: "",
    liabilityAccepted: true,
  });

  useEffect(() => {
    fetchSystemSettingsCached(false)
      .then((s) => {
        if (s?.liabilityFormUrl) setLiabilityUrl(s.liabilityFormUrl);
        if (s?.upiId) setUpiId(s.upiId);
        if (s?.upiPayee) setUpiPayee(s.upiPayee);
      })
      .catch(() => {});
  }, []);

  const fetchNorthfieldProfile = async (email) => {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/referrals/?northfieldEmail=${encodeURIComponent(email)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.found && json.northfieldDelegate) {
        const d = json.northfieldDelegate;
        setRecord(d);
        setForm({
          fullName: d.fullName || user?.displayName || "",
          phone: d.phone || "",
          grade: d.grade || "9th",
          dob: d.dob || "",
          address: d.address || "",
          emergencyName: d.emergencyName || "",
          emergencyPhone: d.emergencyPhone || "",
          experience: d.experience || "",
          pref1Committee: COMMITTEES.includes(d.pref1Committee) ? d.pref1Committee : "DISEC",
          pref1Country: d.pref1Country || "",
          pref2Committee: COMMITTEES.includes(d.pref2Committee) ? d.pref2Committee : "UNHRC",
          pref2Country: d.pref2Country || "",
          pref3Committee: COMMITTEES.includes(d.pref3Committee) ? d.pref3Committee : "UNCSW",
          pref3Country: d.pref3Country || "",
          paymentUtr: d.paymentUtr || "",
          paymentScreenshotUrl: d.paymentScreenshotUrl || "",
          liabilityAccepted: true,
        });
      } else {
        setRecord(null);
        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || user?.displayName || "",
        }));
      }
    } catch (_) {
      setFeedback({ type: "error", text: "Could not load your registration." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u || null);
      setAuthReady(true);
      if (u?.email) {
        syncUserToBackend(u);
        setForm((prev) => ({ ...prev, fullName: prev.fullName || u.displayName || "" }));
        fetchNorthfieldProfile(u.email);
      } else {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const handleGoogleLogin = async () => {
    setGoogleBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      await signInWithGoogle();
    } catch (err) {
      setFeedback({ type: "error", text: err?.message || "Google sign-in failed." });
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: "error", text: "Screenshot file must be under 8MB." });
      return;
    }
    setUploadingProof(true);
    setProofFileName(file.name);
    setFeedback({ type: "", text: "" });
    try {
      const reader = new FileReader();
      reader.onload = () => setProofBase64(String(reader.result || ""));
      reader.readAsDataURL(file);
      const uploaded = await uploadFileToSupabase(file, "payment-screenshots", "NORTHFIELD_PAY");
      if (uploaded) {
        setForm((p) => ({ ...p, paymentScreenshotUrl: uploaded }));
      }
    } catch (_) {
      // Base64 fallback handles server-side upload on submit
    } finally {
      setUploadingProof(false);
    }
  };

  const copyUpi = () => {
    navigator.clipboard?.writeText(upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.email) return;
    setFeedback({ type: "", text: "" });

    const fail = (text) => {
      setFeedback({ type: "error", text });
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    };

    if (!form.fullName.trim() || !form.dob || !form.grade) {
      fail("Please enter your full name, grade, and date of birth.");
      return;
    }
    const cleanPhone = String(form.phone || "").replace(/\D/g, "").slice(-10);
    const cleanEmergencyPhone = String(form.emergencyPhone || "").replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      fail("Please enter a valid 10-digit Indian WhatsApp phone number.");
      return;
    }
    if (!form.emergencyName.trim() || !/^[6-9]\d{9}$/.test(cleanEmergencyPhone)) {
      fail("Please enter your parent/guardian name and a valid 10-digit phone number.");
      return;
    }
    if (cleanPhone === cleanEmergencyPhone) {
      fail("Parent / Emergency number cannot be the same as your own phone number.");
      return;
    }
    const chosen = [form.pref1Committee, form.pref2Committee, form.pref3Committee].filter(Boolean);
    if (chosen.length < 3 || new Set(chosen).size < 3) {
      fail("Please select 3 different committees for your preferences.");
      return;
    }
    if (!form.paymentUtr.trim()) {
      fail("Please enter your UPI transaction ID / UTR reference.");
      return;
    }
    if (!form.paymentScreenshotUrl && !proofBase64) {
      fail("Please upload your ₹1,800 payment screenshot for verification.");
      return;
    }
    if (!form.liabilityAccepted) {
      fail("Please accept the Delegate Terms & Liability Waiver to submit.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/referrals/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "COMPLETE_NORTHFIELD_ONBOARDING",
          email: user.email,
          ...form,
          school: NORTHFIELD_SCHOOL,
          paymentScreenshotBase64: proofBase64 || "",
          screenshotName: proofFileName || "Northfield_Payment_Proof.png",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        fail(json.message || "Could not save your registration. Please try again.");
      } else {
        if (typeof window !== "undefined") {
          localStorage.setItem("resolve_user_registered", "true");
          localStorage.setItem("resolve_user_email", user.email);
          if (json.regId) localStorage.setItem("resolve_delegate_id", json.regId);
        }
        setProofBase64("");
        setProofFileName("");
        setFeedback({ type: "success", text: json.message });
        setIsEditing(false);
        await fetchNorthfieldProfile(user.email);
      }
    } catch (_) {
      fail("Network error while saving registration. Please check your connection and retry.");
    } finally {
      setSaving(false);
    }
  };

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    upiPayee
  )}&am=${NORTHFIELD_FEE}&cu=INR&tn=${encodeURIComponent("Resolve MUN 2.0 Northfield Delegate Fee")}`;
  const qrImageUrl = `https://quickchart.io/qr?size=260&text=${encodeURIComponent(
    upiDeepLink
  )}&ecLevel=M&margin=2&dark=000000&light=ffffff`;

  const topBar = (
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-black/90 backdrop-blur-md">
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
            href="/matrix"
            target="_blank"
            className="h-8 px-2.5 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1"
          >
            <span>Open Seats</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          {user && (
            <>
              <Link
                href="/dashboard"
                className="h-8 px-2.5 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-300 hover:text-white inline-flex items-center"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="h-8 px-2.5 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-400 hover:text-white inline-flex items-center cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );

  if (!authReady || loading) {
    return (
      <div className="min-h-screen bg-[#050508] text-white flex flex-col justify-between">
        {topBar}
        <div className="flex-1 flex items-center justify-center px-4">
          <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
            Loading Northfield Portal...
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  const prefsLocked = Boolean(record?.preferencesLocked);

  return (
    <div className="min-h-screen bg-[#050508] text-white font-sans flex flex-col justify-between antialiased selection:bg-white selection:text-black">
      {topBar}

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2.5">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-emerald-400/70" />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-zinc-400 font-semibold">
              HOST SCHOOL · {NORTHFIELD_SCHOOL.toUpperCase()}
            </span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-emerald-400/70" />
          </div>
          <h1
            className="m-0 text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white"
            style={{ fontFamily: "'Oswald', sans-serif" }}
          >
            Northfield Registration
          </h1>
          <p className="m-0 text-xs sm:text-sm text-zinc-400">
            26–27 December 2026 · Kompally, Hyderabad
          </p>
        </div>

        {/* Fee & Host School Summary Strip */}
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Host School Fee: <strong className="text-white font-mono">₹{NORTHFIELD_FEE.toLocaleString("en-IN")}</strong> flat (no discount codes)
            </span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            No Bus Transport
          </span>
        </div>

        {!user ? (
          /* Sign-In Card */
          <section className="rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d0d13] to-[#08080c] p-6 sm:p-8 text-center space-y-5">
            <div className="w-11 h-11 rounded-xl border border-white/12 bg-white/[0.03] mx-auto flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1.5">
              <h2 className="m-0 text-lg font-bold text-white">
                Sign In to Register
              </h2>
              <p className="m-0 text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                Exclusively for students of {NORTHFIELD_SCHOOL}. Sign in with Google to pick your 3 committees, pay ₹{NORTHFIELD_FEE.toLocaleString("en-IN")}, and get your QR pass.
              </p>
            </div>

            {feedback.text && (
              <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                {feedback.text}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleBusy}
              className="w-full h-11 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-wider hover:bg-zinc-200 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.4 7.33 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.6 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
              </svg>
              <span>{googleBusy ? "Signing In..." : "Continue with Google"}</span>
            </button>

            <Link href="/?open=auth" className="block text-xs text-zinc-400 hover:text-white underline">
              Or sign in with Email &amp; Password
            </Link>
          </section>
        ) : record && !isEditing ? (
          /* Submitted Summary Card */
          <section className="rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d0d13] to-[#08080c] p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {record.paymentStatus === "VERIFIED" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 font-semibold">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Verified Northfield Delegate
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 font-semibold">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      Pending Verification
                    </span>
                  )}
                  <span className="text-xs font-mono text-zinc-500">· {record.regId}</span>
                </div>
                <h2 className="m-0 text-xl font-bold text-white mt-2">{record.fullName}</h2>
                <p className="m-0 text-xs text-zinc-400 mt-0.5">
                  {record.email} · {record.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="h-8 px-3 rounded-lg border border-white/15 bg-white/[0.03] text-xs text-white hover:bg-white/[0.08] flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>

            {feedback.text && (
              <div
                className={`p-3 rounded-lg border text-xs ${
                  feedback.type === "error"
                    ? "border-red-500/40 bg-red-500/10 text-red-300"
                    : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {feedback.text}
              </div>
            )}

            {record.paymentStatus !== "VERIFIED" && (
              <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.05] flex items-start gap-2.5 text-xs text-zinc-300">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">Verification in Progress</strong>
                  <span className="text-zinc-400">
                    Once we verify your ₹{NORTHFIELD_FEE.toLocaleString("en-IN")} payment screenshot, your QR Gate Pass will unlock automatically on your dashboard and by email.
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden text-xs">
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Fee</span>
                <span className="block font-semibold font-mono text-white mt-1">
                  ₹{NORTHFIELD_FEE.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Grade</span>
                <span className="block font-semibold text-white mt-1">{record.grade || "—"}</span>
              </div>
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Allotment</span>
                <span className="block font-semibold text-emerald-400 mt-1 truncate">
                  {record.allocatedCommittee
                    ? `${record.allocatedCommittee}${record.allocatedCountry ? ` · ${record.allocatedCountry}` : ""}`
                    : "Pending"}
                </span>
              </div>
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Pref 1</span>
                <span className="block font-semibold text-white mt-1 truncate">
                  {record.pref1Committee} {record.pref1Country ? `· ${record.pref1Country}` : ""}
                </span>
              </div>
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Pref 2</span>
                <span className="block font-semibold text-white mt-1 truncate">
                  {record.pref2Committee} {record.pref2Country ? `· ${record.pref2Country}` : ""}
                </span>
              </div>
              <div className="bg-[#08080c] p-3">
                <span className="block text-[10px] font-mono uppercase text-zinc-500">Pref 3</span>
                <span className="block font-semibold text-white mt-1 truncate">
                  {record.pref3Committee} {record.pref3Country ? `· ${record.pref3Country}` : ""}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                href="/dashboard"
                className="h-10 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-zinc-200"
              >
                <span>Open Dashboard &amp; Pass</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href={liabilityUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-xl border border-white/12 bg-white/[0.03] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/[0.07]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Liability Waiver</span>
              </a>
            </div>
          </section>
        ) : (
          /* Registration Form */
          <section className="rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d0d13] to-[#08080c] p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                  Signed in as {user.email}
                </span>
                <h2 className="m-0 text-base sm:text-lg font-bold text-white mt-0.5">
                  {record ? "Update Your Registration" : "Student Details & Payment"}
                </h2>
              </div>
              {record && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            {feedback.text && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  feedback.type === "error"
                    ? "border-red-500/40 bg-red-500/10 text-red-300"
                    : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Student Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={LABEL_CLS}>Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Full name for certificate & ID"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>WhatsApp Number *</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="10-digit mobile number"
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>School</label>
                  <input
                    type="text"
                    disabled
                    value={NORTHFIELD_SCHOOL}
                    className="w-full h-10 px-3 rounded-lg bg-white/[0.02] border border-white/[0.08] text-xs text-zinc-400 cursor-not-allowed"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={LABEL_CLS}>Grade *</label>
                    <select
                      value={form.grade}
                      onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))}
                      className={`${INPUT_CLS} bg-[#111116]`}
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Date of Birth *</label>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Parent / Guardian Name *</label>
                  <input
                    type="text"
                    value={form.emergencyName}
                    onChange={(e) => setForm((p) => ({ ...p, emergencyName: e.target.value }))}
                    placeholder="Parent or guardian name"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Parent / Emergency Phone *</label>
                  <input
                    type="tel"
                    value={form.emergencyPhone}
                    onChange={(e) => setForm((p) => ({ ...p, emergencyPhone: e.target.value }))}
                    placeholder="Must differ from your phone"
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Home Address (Optional)</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Area, Kompally / Hyderabad"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Past MUN Experience</label>
                  <input
                    type="text"
                    value={form.experience}
                    onChange={(e) => setForm((p) => ({ ...p, experience: e.target.value }))}
                    placeholder="First timer or past MUNs"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              {/* 3 Distinct Committee Preferences */}
              <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    3 Committee Preferences *
                  </span>
                  {prefsLocked ? (
                    <span className="text-[10px] font-mono text-zinc-400">
                      Locked (Already Allotted)
                    </span>
                  ) : (
                    <Link
                      href="/matrix"
                      target="_blank"
                      className="text-[11px] font-mono text-emerald-400 hover:underline"
                    >
                      Check Open Portfolios →
                    </Link>
                  )}
                </div>

                {[1, 2, 3].map((n) => {
                  const commKey = `pref${n}Committee`;
                  const countryKey = `pref${n}Country`;
                  return (
                    <div key={n} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                          Choice {n} — Committee
                        </label>
                        <select
                          disabled={prefsLocked}
                          value={form[commKey]}
                          onChange={(e) => setForm((p) => ({ ...p, [commKey]: e.target.value }))}
                          className={`${INPUT_CLS} bg-[#111116] disabled:opacity-50`}
                        >
                          {COMMITTEES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                          Choice {n} — Country / Portfolio
                        </label>
                        <input
                          type="text"
                          disabled={prefsLocked}
                          value={form[countryKey]}
                          onChange={(e) => setForm((p) => ({ ...p, [countryKey]: e.target.value }))}
                          placeholder={
                            form[commKey] === "Marvel"
                              ? "Preferred character(s)"
                              : form[commKey] === "IFI"
                              ? "Actor / Director preference"
                              : "e.g. India / Japan / Brazil"
                          }
                          className={`${INPUT_CLS} disabled:opacity-50`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ₹1,800 UPI Payment Section */}
              <div className="rounded-xl border border-white/12 bg-black/50 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-white block">
                      Pay ₹{NORTHFIELD_FEE.toLocaleString("en-IN")} via UPI *
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      Host school student rate · No bus transport · Payee: {upiPayee}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 font-mono text-xs font-bold text-emerald-300">
                    ₹{NORTHFIELD_FEE.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="bg-white p-2 rounded-xl shrink-0">
                    <img
                      src={qrImageUrl}
                      alt={`UPI QR for ₹${NORTHFIELD_FEE}`}
                      className="w-36 h-36 block object-contain"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-white/12 bg-white/[0.03]">
                      <span className="font-mono text-zinc-200 truncate">{upiId}</span>
                      <button
                        type="button"
                        onClick={copyUpi}
                        className="text-zinc-400 hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedUpi ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span className="text-[11px]">{copiedUpi ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <a
                      href={upiDeepLink}
                      className="w-full h-9 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Open UPI App &amp; Pay ₹{NORTHFIELD_FEE.toLocaleString("en-IN")}</span>
                    </a>
                    <p className="m-0 text-[11px] text-zinc-500 leading-relaxed">
                      After paying ₹{NORTHFIELD_FEE.toLocaleString("en-IN")}, enter the 12-digit UTR below and upload your screenshot.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className={LABEL_CLS}>UPI Transaction ID / UTR *</label>
                    <input
                      type="text"
                      value={form.paymentUtr}
                      onChange={(e) => setForm((p) => ({ ...p, paymentUtr: e.target.value }))}
                      placeholder="12-digit UTR / Ref ID"
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Payment Screenshot *</label>
                    <label className="flex items-center justify-between gap-2 h-10 px-3 rounded-lg bg-white/[0.04] border border-white/12 hover:border-white/30 text-xs text-zinc-300 cursor-pointer">
                      <span className="truncate">
                        {uploadingProof
                          ? "Uploading..."
                          : proofFileName
                          ? `✓ ${proofFileName}`
                          : form.paymentScreenshotUrl
                          ? "✓ Screenshot attached"
                          : "Upload Screenshot"}
                      </span>
                      <Upload className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleProofUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Terms & Waiver */}
              <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer p-3.5 rounded-xl border border-white/10 bg-white/[0.02]">
                <input
                  type="checkbox"
                  checked={form.liabilityAccepted}
                  onChange={(e) => setForm((p) => ({ ...p, liabilityAccepted: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-white rounded cursor-pointer shrink-0"
                />
                <span className="leading-relaxed">
                  I am a student of {NORTHFIELD_SCHOOL} registering for Resolve MUN 2.0 (26–27 Dec 2026) and agree to the{" "}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowTermsModal(true);
                    }}
                    className="text-white underline hover:text-zinc-300 cursor-pointer"
                  >
                    Delegate Terms
                  </button>{" "}
                  and{" "}
                  <a
                    href={liabilityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white underline hover:text-zinc-300"
                  >
                    Liability Waiver
                  </a>
                  . Fees are non-refundable.
                </span>
              </label>

              <button
                type="submit"
                disabled={saving || uploadingProof}
                className="w-full h-11 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-wider hover:bg-zinc-200 cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? "Submitting..."
                  : record
                  ? "Save Changes"
                  : `Submit Northfield Registration · ₹${NORTHFIELD_FEE.toLocaleString("en-IN")}`}
              </button>
            </form>
          </section>
        )}
      </main>

      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="max-w-lg w-full max-h-[80vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0a0a0e] p-5 sm:p-6 space-y-4 text-xs text-zinc-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white m-0">Delegate Terms</h3>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-2.5 leading-relaxed">
              <p className="m-0">
                <strong className="text-white">Host School Rate:</strong> The ₹1,800 flat rate applies exclusively to students currently enrolled at {NORTHFIELD_SCHOOL}. No bus transport or discount codes apply.
              </p>
              <p className="m-0">
                <strong className="text-white">Non-Refundable:</strong> All fees are strictly non-refundable once paid. Pass transfers require Secretariat pre-approval at /transfer.
              </p>
              <p className="m-0">
                <strong className="text-white">Conduct &amp; Safety:</strong> Delegates must follow school and Secretariat rules, carry their school/conference ID, and take responsibility for personal belongings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full h-9 rounded-lg bg-white text-black text-xs font-bold uppercase cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
