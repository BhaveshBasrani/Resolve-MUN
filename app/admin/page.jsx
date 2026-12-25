"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import SecMouComposerModal from "@/components/admin/SecMouComposerModal";
import {
  getDelegateReferralCode,
  getStallCouponCode,
  isReferralVerified,
  RES_POINTS_PER_REFERRAL,
  RES_POINT_RUPEE_VALUE,
} from "@/lib/referrals";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  Bell,
  ClipboardList,
  FileText,
  Search,
  Users,
  Building2,
  UserX,
  FileCheck2,
  Mail,
  Sliders,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Download,
  ExternalLink,
  ChevronRight,
  Eye,
  Check,
  X,
  Lock,
  LogIn,
  Send,
  AlertCircle,
  Copy,
  Award,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  Edit3,
  Trash2,
  Layers,
  QrCode,
  Camera,
  Volume2,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  FolderPlus,
  FileUp,
  Sparkles,
  MessageSquare,
  Phone,
  UserPlus,
  Link2,
  Printer
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Progress } from "@/components/ui/progress";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/app-1-utils/sidebar";

import {
  app1Activity,
  app1Chart,
  app1ChartConfig,
  app1Projects,
  app1User,
} from "@/components/ui/app-1-utils/app-1-data";
import { App1Sidebar } from "@/components/ui/app-1-utils/app-1-sidebar";

import { auth, googleProvider } from "@/lib/firebase";
import { signInWithPopup, onAuthStateChanged, signOut } from "firebase/auth";

// Role tag helper only (real admin authorization is enforced server-side via HttpOnly session cookie)
const ADMIN_EMAILS = [
  "bhaveshkumarbasrani@gmail.com",
  "adityabejugam@gmail.com",
  "resolve.mun@gmail.com",
  "munresolve@gmail.com",
];

const COMMITTEES = [
  "UNCSW",
  "UNHRC",
  "DISEC",
  "Lok Sabha",
  "Marvel",
];

const COMMITTEES_CONFIG = [
  { id: "UNCSW", name: "UN Commission on the Status of Women", totalSeats: 60, type: "Gender Equality & Global Rights" },
  { id: "UNHRC", name: "United Nations Human Rights Council", totalSeats: 70, type: "Human Rights & Global Law" },
  { id: "DISEC", name: "Disarmament & International Security", totalSeats: 80, type: "Security & Disarmament" },
  { id: "Lok Sabha", name: "Lok Sabha (Indian Parliament)", totalSeats: 85, type: "National Parliamentary Crisis" },
  { id: "Marvel", name: "Marvel Crisis Committee", totalSeats: 50, type: "Continuous Crisis & Tactical Multiverse" },
];

const isLumenDelegate = (d) =>
  Boolean(
    d &&
      (String(d.regId || "").toUpperCase().startsWith("RM-LMN-") ||
        String(d.paymentUTR || "").toUpperCase() === "LUMEN-ACQUIRED" ||
        String(d.referral || "").toUpperCase() === "LUMEN-MUN")
  );

const isNorthfieldDelegate = (d) =>
  Boolean(
    d &&
      (String(d.regId || "").toUpperCase().startsWith("RM-NF-") ||
        String(d.referral || "").toUpperCase() === "NORTHFIELD" ||
        String(d.additional_info || d.additionalInfo || "").toUpperCase().includes("NORTHFIELD_HOST_SCHOOL"))
  );

const parseDateMs = (val) => {
  if (!val) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.includes("/")) {
      const parts = trimmed.split(" ");
      const dParts = parts[0].split("/");
      if (dParts.length === 3) {
        const d = parseInt(dParts[0], 10);
        const m = parseInt(dParts[1], 10) - 1;
        const y = parseInt(dParts[2], 10);
        const tParts = parts[1] ? parts[1].split(":") : [0, 0, 0];
        const dateObj = new Date(y, m, d, parseInt(tParts[0] || 0, 10), parseInt(tParts[1] || 0, 10), parseInt(tParts[2] || 0, 10));
        const ms = dateObj.getTime();
        if (!isNaN(ms)) return ms;
      }
    }
    const ms = new Date(trimmed).getTime();
    if (!isNaN(ms)) return ms;
  }
  return 0;
};

const formatDisplayDate = (val) => {
  if (!val) return "Live";
  const ms = parseDateMs(val);
  if (!ms) return String(val).slice(0, 19);
  const d = new Date(ms);
  const datePart = d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
};

export default function SuperAdminPage() {
  // Authentication & Access State
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState("resolve.mun@gmail.com");
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminPinError, setAdminPinError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authenticatedUser, setAuthenticatedUser] = useState(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState("overview");

  // Database Records
  const [registrations, setRegistrations] = useState([]);
  const [socialsPasses, setSocialsPasses] = useState([]);
  const [delegations, setDelegations] = useState([]);
  const [abandonedLeads, setAbandonedLeads] = useState([]);
  const [ebApplications, setEbApplications] = useState([]);
  const [ocApplications, setOcApplications] = useState([]);
  const [secApplications, setSecApplications] = useState([]);
  const [transferRequests, setTransferRequests] = useState([]);
  const [reallocationRequests, setReallocationRequests] = useState([]);
  const [reallocBusyId, setReallocBusyId] = useState("");
  const [secretariatRoster, setSecretariatRoster] = useState([]);
  const [secRosterForm, setSecRosterForm] = useState({
    fullName: "",
    email: "",
    allottedRole: "USG Delegate Affairs",
    department: "",
  });
  const [secRosterSaving, setSecRosterSaving] = useState(false);
  const [secLinkCopied, setSecLinkCopied] = useState(false);
  const [siteUsers, setSiteUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [bannerNotice, setBannerNotice] = useState(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [committeeFilter, setCommitteeFilter] = useState("ALL");
  const [prefCommitteeFilter, setPrefCommitteeFilter] = useState("ALL");
  const [prefRankFilter, setPrefRankFilter] = useState("ANY");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [delegateSortBy, setDelegateSortBy] = useState("DATE_DESC");
  const [leadFilter, setLeadFilter] = useState("ALL");
  const [appTypeFilter, setAppTypeFilter] = useState("ALL");

  // Delegate Mutation Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    institution: "",
    grade: "11",
    dob: "",
    allocatedCommittee: "DISEC",
    allocatedCountry: "",
    paymentStatus: "VERIFIED",
    paymentUTR: "OFFLINE-MANUAL",
  });
  const [editingDelegate, setEditingDelegate] = useState(null);
  const [viewingDossier, setViewingDossier] = useState(null);
  const [auditBusy, setAuditBusy] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [allottingDelegate, setAllottingDelegate] = useState(null);
  const [viewingDraftLead, setViewingDraftLead] = useState(null);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("ALL");
  const [leadNotesDrafts, setLeadNotesDrafts] = useState({});
  const [savingLeadId, setSavingLeadId] = useState(null);
  const [emailQuota, setEmailQuota] = useState(null);
  const [emailRoutingBusy, setEmailRoutingBusy] = useState(false);
  const [leadsFilter, setLeadsFilter] = useState("ALL");
  const [allotForm, setAllotForm] = useState({
    committee: "DISEC",
    country: "",
    sendEmail: false,
  });
  const [liveMatrix, setLiveMatrix] = useState(null);
  const [liveMatrixLoading, setLiveMatrixLoading] = useState(false);
  const [allotMatrixSearch, setAllotMatrixSearch] = useState("");

  const refreshLiveMatrix = useCallback(async () => {
    setLiveMatrixLoading(true);
    try {
      const res = await fetch("/api/matrix?fresh=1", { cache: "no-store" });
      const data = await res.json();
      if (data?.status === "success") setLiveMatrix(data);
    } catch (_) {}
    finally {
      setLiveMatrixLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allottingDelegate) {
      setAllotMatrixSearch("");
      refreshLiveMatrix();
    }
  }, [allottingDelegate, refreshLiveMatrix]);

  // Committee Capacities & Dossier Files
  const [committeeCapacities, setCommitteeCapacities] = useState({
    "UNCSW": 60,
    "UNHRC": 70,
    "DISEC": 80,
    "Lok Sabha": 85,
    "LOK SABHA": 85,
    "Marvel": 50,
  });
  const [committeeDocuments, setCommitteeDocuments] = useState({});
  const [capacitiesSaving, setCapacitiesSaving] = useState(false);
  const [newDossierFile, setNewDossierFile] = useState({ committee: "DISEC", title: "", url: "", type: "pdf" });
  const [newRefCode, setNewRefCode] = useState({ code: "", ambassador: "", finalFee: 2350, active: true });

  // Ultra-Fast Pass Scanner State (2 scans/sec throughput)
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerMode, setScannerMode] = useState("GATE"); // "GATE" | "BUS"
  const [scannerDay, setScannerDay] = useState("Day 1");
  const [scannerActionType, setScannerActionType] = useState("ENTRY");
  const [scannerInput, setScannerInput] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const scannerVideoRef = useRef(null);
  const scannerInputRef = useRef(null);

  // In-Site Payment Screenshot Lightbox & Document Viewer
  const [viewingImage, setViewingImage] = useState(null);
  const [viewingDelegate, setViewingDelegate] = useState(null);
  const [imageZoom, setImageZoom] = useState(1);
  const [imageRotation, setImageRotation] = useState(0);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [lightboxMode, setLightboxMode] = useState("image"); // "image" | "preview"

  // Secretariat MOU Gmail-Style Composer Modal
  const [mouComposerOpen, setMouComposerOpen] = useState(false);
  const [mouInitialRecipients, setMouInitialRecipients] = useState(null);

  // Google Drive URL & Thumbnail Resolvers
  const getDriveFileId = (url) => {
    if (!url) return null;
    const s = String(url).trim();
    const match = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      s.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
      s.match(/\/d\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  };

  const getDirectImageUrl = (url) => {
    if (!url) return "";
    const s = String(url).trim();
    if (s.startsWith("data:") || s.startsWith("blob:")) return s;
    const fileId = getDriveFileId(s);
    if (fileId) {
      return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
    }
    return s;
  };

  const getDrivePreviewUrl = (url) => {
    if (!url) return "";
    const s = String(url).trim();
    const fileId = getDriveFileId(s);
    if (fileId) {
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    // Direct PDF URLs (e.g. Supabase storage) render natively without Google Docs Viewer embedding blocks
    if (s.toLowerCase().includes(".pdf")) {
      return s;
    }
    if (s.toLowerCase().includes(".doc") || s.toLowerCase().includes(".docx") || s.toLowerCase().includes(".ppt")) {
      return `https://docs.google.com/viewer?url=${encodeURIComponent(s)}&embedded=true`;
    }
    return s;
  };

  const openScreenshotLightbox = (url, delegate = null) => {
    if (!url) return;
    setViewingImage(url);
    setViewingDelegate(delegate);
    setImageZoom(1);
    setImageRotation(0);
    setImageLoadError(false);
    const isPdf = typeof url === "string" && (url.toLowerCase().endsWith(".pdf") || url.toLowerCase().includes(".pdf"));
    setLightboxMode(isPdf ? "preview" : "image");
  };

  const handleUpdateProofUrl = async (regId, proofUrl) => {
    if (!regId || !proofUrl) return;
    setRegistrations((prev) =>
      prev.map((d) => (d.regId === regId ? { ...d, paymentScreenshotURL: proofUrl } : d))
    );
    notify(`Saved receipt link for ${regId}`);
    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          
          action: "ADMIN_UPDATE_DELEGATE",
          regId,
          updates: { payment_screenshot_url: proofUrl, PaymentScreenshotURL: proofUrl },
        }),
      });
    } catch (_) { }
  };

  // Team Applicant Full Inspector Modal State
  const [selectedTeamApp, setSelectedTeamApp] = useState(null);

  const handleUpdateApplicantStatus = async (app, newStatus) => {
    if (!app) return;
    const appId = app.appId || app.id;
    const roleType = app.roleType || "OC";

    // Optimistically update locally
    if (roleType === "OC") {
      setOcApplications((prev) =>
        prev.map((a) => (a.appId === appId || a.id === appId ? { ...a, status: newStatus } : a))
      );
    } else if (roleType === "EB") {
      setEbApplications((prev) =>
        prev.map((a) => (a.appId === appId || a.id === appId ? { ...a, status: newStatus } : a))
      );
    } else {
      setSecApplications((prev) =>
        prev.map((a) => (a.appId === appId || a.id === appId ? { ...a, status: newStatus } : a))
      );
    }

    if (selectedTeamApp && (selectedTeamApp.appId === appId || selectedTeamApp.id === appId)) {
      setSelectedTeamApp((prev) => ({ ...prev, status: newStatus }));
    }

    notify(`Application marked as ${newStatus}`);

    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          
          action: "ADMIN_UPDATE_APPLICANT_STATUS",
          appId,
          roleType,
          email: app.email,
          fullName: app.fullName || app.name,
          position:
            app.position ||
            app.prefCommittee1 ||
            (roleType === "OC" ? "Organizing Committee" : roleType === "EB" ? "Executive Board" : "Secretariat"),
          newStatus,
        }),
      });
      if (newStatus === "Accepted") {
        notify(`Acceptance offer email dispatched to ${app.email}!`);
      }
    } catch (_) { }
  };

  const handleDeleteApplicant = async (app) => {
    if (!app) return;
    const appId = app.appId || app.id || "";
    const roleType = (app.roleType || "OC").toUpperCase();
    const email = (app.email || "").trim().toLowerCase();
    const name = app.fullName || app.name || "Candidate";
    if (!confirm(`Are you sure you want to permanently delete application for "${name}" (${roleType}${appId ? " - " + appId : ""})?`)) {
      return;
    }

    const matchesApp = (a) => {
      if (appId && (a.appId === appId || a.id === appId)) return true;
      if (email && a.email && a.email.trim().toLowerCase() === email) return true;
      return false;
    };

    setOcApplications((prev) => prev.filter((a) => !matchesApp(a)));
    setEbApplications((prev) => prev.filter((a) => !matchesApp(a)));
    setSecApplications((prev) => prev.filter((a) => !matchesApp(a)));

    if (selectedTeamApp && matchesApp(selectedTeamApp)) {
      setSelectedTeamApp(null);
    }
    notify(`Application for ${name} deleted successfully!`);

    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          
          action: "ADMIN_DELETE_APPLICATION",
          appId,
          roleType,
          email: app.email,
        }),
      });
    } catch (_) { }
  };

  // CRM Mailer State
  const [crmRecipientMode, setCrmRecipientMode] = useState("ALL_DELEGATES");
  const [crmEmailTo, setCrmEmailTo] = useState("");
  const [crmSubject, setCrmSubject] = useState("Official Notice — Resolve MUN 2.0");
  const [crmMessageBody, setCrmMessageBody] = useState("");
  const [crmSending, setCrmSending] = useState(false);
  const [appsScriptStatus, setAppsScriptStatus] = useState(null);
  const [appsScriptChecking, setAppsScriptChecking] = useState(false);
  const [showAppsScriptGuide, setShowAppsScriptGuide] = useState(false);

  // Settings State
  const [siteSettings, setSiteSettings] = useState({
    registrationsOpen: true,
    delegateOpen: true,
    delegationOpen: true,
    ocOpen: true,
    ebOpen: false,
    socialsOpen: true,
    secretariatOpen: false,
    roundName: "Round 1",
    delegateFee: "2670",
    maxDiscount: "300",
    delegationFee: "2200",
    ocFeeFull: "1500",
    upiId: "9618768589@nyes",
    upiPayee: "Nukala Sai Teja",
  });
  const [settingsSaving, setSettingsSaving] = useState(false);

  const notify = (msg, type = "success") => {
    setBannerNotice({ text: msg, type });
    setTimeout(() => setBannerNotice(null), 4000);
  };

  // Check persistent server-side HttpOnly session
  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (active && j?.authenticated) {
          setIsAdminUnlocked(true);
        }
      })
      .catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setAuthenticatedUser(user);
        try {
          const idToken = await user.getIdToken();
          const res = await fetch("/api/admin/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: "google", idToken }),
          });
          if (active && res.ok) {
            setIsAdminUnlocked(true);
          }
        } catch (_) {}
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Fetch live admin data with 10s SWR bypass support
  const fetchAdminData = async (force = false) => {
    setIsLoading(true);
    try {
      const refreshParam = force ? "?refresh=true" : "";
      const res = await fetch(`/api/admin${refreshParam}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json.status === "success" || json.registrations) {
          const rawDels = json.registrations || [];
          const normalizedDels = rawDels.map((d, idx) => {
            const screenshotUrl = d.paymentScreenshotURL || d.payment_screenshot_url || d.screenshotUrl || d.driveUrl || d.DriveURL || d.PaymentScreenshotURL || "";
            const hasValidProof = Boolean(screenshotUrl && String(screenshotUrl).trim().startsWith("http"));
            const rawPay = (d.paymentStatus || (d.paymentVerified === "verified" ? "VERIFIED" : "PENDING")).toUpperCase();
            const isFailed = rawPay.includes("FAIL") || rawPay.includes("REJECT");
            const isVerified = !isFailed && (rawPay === "VERIFIED" || rawPay.includes("VERIF"));

            return {
              ...d,
              regId: d.regId || d.delegateId || d.id || `RM26-DEL-${1000 + idx}`,
              fullName: d.fullName || d.name || "Delegate",
              email: d.email || "",
              phone: String(d.phone || ""),
              institution: d.institution || d.school || "",
              grade: d.grade || "",
              dob: d.dob || d.birth_date || "",
              address: d.address || d.residential_address || "",
              transport: d.transport || d.transport_needed || "No",
              experience: d.experience || d.mun_experience || "",
              emergencyName: d.emergencyName || d.emergency_name || d.parent_name || "",
              emergencyPhone: String(d.emergencyPhone || d.emergency_phone || d.parent_phone || ""),
              pref1_committee: d.pref1_committee || d.CommitteePref1 || "",
              pref1_country: d.pref1_country || "",
              pref2_committee: d.pref2_committee || d.CommitteePref2 || "",
              pref2_country: d.pref2_country || "",
              pref3_committee: d.pref3_committee || d.CommitteePref3 || "",
              pref3_country: d.pref3_country || "",
              preferencesUpdatedCount: Number(d.preferencesUpdatedCount ?? d.preferences_updated_count ?? 0),
              preferencesLocked: Boolean(d.preferencesLocked || Number(d.preferences_updated_count || 0) >= 1),
              allocatedCommittee: d.allocatedCommittee || "",
              allocatedCountry: d.allocatedCountry || "",
              paymentUTR: d.paymentUTR || d.utr || "",
              referral: String(d.referral || d.referralCode || d.referral_code || "").trim().toUpperCase(),
              referralCode: String(d.referral || d.referralCode || d.referral_code || "").trim().toUpperCase(),
              registrationFee: d.registrationFee ?? d.registration_fee ?? null,
              paymentStatus: isFailed ? "FAILED" : isVerified ? "VERIFIED" : "PENDING",
              paymentScreenshotURL: screenshotUrl,
              hasValidProof,
              timestamp: d.timestamp || d.created_at || "",
            };
          });

          const rawDelegations = json.delegations || [];
          const normalizedDelegations = rawDelegations.map((d, idx) => ({
            ...d,
            delegationId: d.delegationId || d.id || `RM26-INST-${1000 + idx}`,
            instName: d.instName || d.delegationName || "Institution",
            adviserName: d.adviserName || d.headDelegateName || "",
            adviserEmail: d.adviserEmail || d.email || "",
            adviserPhone: String(d.adviserPhone || d.phone || ""),
            delegateCount: parseInt(d.delegateCount || d.size || 6),
            totalAmount: d.totalAmount || "₹13,200",
            paymentUTR: d.paymentUTR || d.utr || "",
            paymentScreenshotURL: d.paymentScreenshotURL || d.payment_screenshot_url || d.screenshotUrl || d.driveUrl || d.DriveURL || d.PaymentScreenshotURL || "",
            paymentStatus: (d.paymentStatus || "PENDING").toUpperCase(),
            timestamp: d.timestamp || d.created_at || "",
          }));

          const rawUsers = (json.siteUsers || []).filter(
            (u) => u && u.email && typeof u.email === "string" && u.email.trim().includes("@")
          );
          const normalizedUsers = rawUsers.map((u, idx) => ({
            ...u,
            id: u.id || u.uid || `usr_${idx}`,
            name: u.fullName || u.name || (u.email ? u.email.split("@")[0] : "User"),
            fullName: u.fullName || u.name || (u.email ? u.email.split("@")[0] : "User"),
            email: u.email.trim().toLowerCase(),
            role: (u.role || (ADMIN_EMAILS.includes((u.email || "").toLowerCase()) ? "ADMIN" : "DELEGATE")).toUpperCase(),
            avatarUrl: u.avatarUrl || u.avatar || "",
            lastActive: u.lastActive || u.updated_at || u.timestamp || new Date().toISOString(),
          }));

          setRegistrations(normalizedDels);
          const rawSocials = json.socialsPasses || [];
          setSocialsPasses(
            rawSocials.map((s, idx) => {
              const screenshotUrl = s.paymentScreenshotURL || s.payment_screenshot_url || "";
              const rawPay = String(s.paymentStatus || "PENDING").toUpperCase();
              const isFailed = rawPay.includes("FAIL") || rawPay.includes("REJECT");
              const isVerified = !isFailed && (rawPay === "VERIFIED" || rawPay.includes("VERIF"));
              return {
                ...s,
                regId: s.regId || s.id || `RM-SOC-${1000 + idx}`,
                fullName: s.fullName || s.name || "Socials Attendee",
                email: s.email || "",
                phone: String(s.phone || ""),
                institution: s.institution || s.school || "Individual",
                grade: s.grade || "",
                dob: s.dob || "",
                emergencyName: s.emergencyName || s.emergency_name || "",
                emergencyPhone: String(s.emergencyPhone || s.emergency_phone || ""),
                transport: s.transport || "Individual (Self Commute)",
                referral: String(s.referral || s.referralCode || "").trim().toUpperCase(),
                registrationFee: Number(s.registrationFee ?? s.registration_fee ?? 499),
                paymentUTR: s.paymentUTR || s.payment_utr || "",
                paymentScreenshotURL: screenshotUrl,
                paymentStatus: isFailed ? "FAILED" : isVerified ? "VERIFIED" : "PENDING",
                timestamp: s.timestamp || s.created_at || "",
              };
            })
          );
          setDelegations(normalizedDelegations);
          // Retain all leads with valid contact credentials (email, phone, or name)
          const validLeads = (json.abandonedLeads || []).filter(
            (l) => Boolean((l.email && l.email.includes("@")) || l.phone || l.name || l.fullName)
          );
          setAbandonedLeads(validLeads);
          setOcApplications(json.ocApplicants || []);
          setSecApplications(json.secretariatApplicants || []);
          setSecretariatRoster(json.secretariatRoster || []);
          setReallocationRequests(Array.isArray(json.reallocationRequests) ? json.reallocationRequests : []);
          setEbApplications(json.ebApplicants || []);
          setSiteUsers(normalizedUsers);

          // Fetch Allocation Transfer pre-approval requests
          fetch(`/api/transfer/`, { cache: "no-store" })
            .then((r) => r.json())
            .then((trJson) => {
              if (trJson?.success && Array.isArray(trJson.transfers)) {
                setTransferRequests(trJson.transfers);
              }
            })
            .catch(() => {});

          if (json.emailQuota) {
            setEmailQuota(json.emailQuota);
          }

          if (json.settings) {
            setSiteSettings((prev) => ({
              ...prev,
              ...json.settings,
            }));
            if (json.settings.committeeCapacities) {
              setCommitteeCapacities(json.settings.committeeCapacities);
            }
            if (json.settings.committeeDocuments) {
              setCommitteeDocuments(json.settings.committeeDocuments);
            }
          }

          setLastSyncTime(new Date().toLocaleTimeString());
        }
      }
    } catch (err) {
      console.warn("Admin data load notice:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdminUnlocked) {
      fetchAdminData();
    }
  }, [isAdminUnlocked]);

  // Unlock Handlers (100% server-verified HttpOnly session cookies)
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    const password = adminPinInput.trim();
    const email = adminEmailInput.trim().toLowerCase();
    setAdminPinError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", email, password }),
      });
      const json = await res.json();
      if (res.ok && json.authenticated) {
        setIsAdminUnlocked(true);
        setAdminPinInput("");
        notify("Welcome to Resolve MUN Command Center");
      } else {
        setAdminPinError(json.message || "Invalid administrator credentials. Access denied.");
      }
    } catch (_) {
      setAdminPinError("Network error verifying credentials.");
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setAdminPinError("");
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const idToken = await res.user.getIdToken();
      const authRes = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "google", idToken }),
      });
      const json = await authRes.json();
      if (authRes.ok && json.authenticated) {
        setIsAdminUnlocked(true);
        notify(`Authenticated as ${json.email}`);
      } else {
        await signOut(auth);
        setAdminPinError(json.message || "Access Restricted: Account is not in the Secretariat admin whitelist.");
      }
    } catch (err) {
      setAdminPinError(err.message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
      await signOut(auth);
    } catch (_) { }
    sessionStorage.removeItem("resolve_admin_unlocked");
    setIsAdminUnlocked(false);
    setAuthenticatedUser(null);
  };

  // Web Audio Synthesizer Chime for Scanner Feedback
  const playSuccessChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (_) { }
  };

  // Delegate Mutation: Allocate Committee & Portfolio (Optimistic + verified cloud sync)
  const handleUpdateAllocation = async (regId, comm, port, email = "", fullName = "", dbId = "") => {
    const cleanComm = String(comm || "").trim();
    const cleanPort = String(port || "").trim() || "Delegate";
    if (!cleanComm) {
      notify("Select a committee before saving allocation", "error");
      return;
    }

    const matchRow = (d) =>
      dbId ? d.id === dbId : (d.regId === regId && (!email || (d.email || "").toLowerCase() === email.toLowerCase())) || d.id === regId;

    // 1. Optimistic update
    setRegistrations((prev) =>
      prev.map((d) =>
        matchRow(d)
          ? { ...d, allocatedCommittee: cleanComm, allocatedCountry: cleanPort, status: "ALLOTTED" }
          : d
      )
    );

    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_ALLOT_COMMITTEE",
          id: dbId || undefined,
          regId,
          email,
          fullName,
          committee: cleanComm,
          country: cleanPort,
          sendEmail: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status === "error") {
        notify(data.message || "Failed to save allocation to database", "error");
        return;
      }
      const mailNote = data.dispatchStatus ? ` · Email: ${data.dispatchStatus}` : "";
      notify(`Allocated ${cleanComm} · ${cleanPort} to ${fullName || regId}${mailNote}`);
    } catch (err) {
      notify("Failed to sync allocation to cloud", "error");
    }
  };

  // Delegate Mutation: Clear / Remove Allocation (Optimistic & Zero Lag)
  const handleClearAllocation = async (regId, fullName, email, dbId = "") => {
    if (!window.confirm(`Are you sure you want to remove the committee and portfolio allocation for ${fullName || regId}?`)) {
      return;
    }

    const matchRow = (d) =>
      dbId ? d.id === dbId : (d.regId === regId && (!email || (d.email || "").toLowerCase() === email.toLowerCase())) || d.id === regId;

    // 1. Optimistic update
    setRegistrations((prev) =>
      prev.map((d) =>
        matchRow(d)
          ? { ...d, allocatedCommittee: "", allocatedCountry: "", status: "PENDING" }
          : d
      )
    );
    notify(`Allocation removed for ${fullName || regId}`);
    if (allottingDelegate && matchRow(allottingDelegate)) {
      setAllottingDelegate(null);
    }

    // 2. Background cloud sync
    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_CLEAR_ALLOCATION",
          id: dbId || undefined,
          regId,
          email,
        }),
      });
    } catch (err) {
      notify("Failed to sync cleared allocation to cloud", "error");
    }
  };

  // Add Delegate (Optimistic & Zero Lag)
  const handleAddDelegateSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.fullName.trim() || !addForm.email.trim()) {
      notify("Full Name and Email are required", "error");
      return;
    }

    const genId = `RM26-DEL-${Math.floor(1000 + Math.random() * 9000)}`;
    const optimisticDel = {
      ...addForm,
      id: genId,
      _id: genId,
      regId: genId,
      delegateId: genId,
      name: addForm.fullName,
      status: addForm.allocatedCountry ? "ALLOTTED" : "Confirmed",
      paymentVerified: addForm.paymentStatus === "VERIFIED" ? "verified" : "Pending",
      checkInDay1: "Absent",
      checkInDay2: "Absent",
      checkInDay3: "Absent",
      timestamp: new Date().toISOString(),
    };

    // 1. Optimistic prepend to state
    setRegistrations((prev) => [optimisticDel, ...prev]);
    setIsAddModalOpen(false);
    notify(`Delegate ${addForm.fullName} added successfully!`);
    setAddForm({
      fullName: "",
      email: "",
      phone: "",
      institution: "",
      grade: "11",
      dob: "",
      allocatedCommittee: "DISEC",
      allocatedCountry: "",
      paymentStatus: "VERIFIED",
      paymentUTR: "OFFLINE-MANUAL",
    });

    // 2. Background sync
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_ADD_DELEGATE",
          
          regId: genId,
          ...optimisticDel,
        }),
      });
      const data = await res.json();
      if (data.status !== "success") {
        notify(data.message || "Failed to persist delegate to cloud", "error");
      }
    } catch (err) {
      console.warn("Cloud delegate save error:", err);
    }
  };

  // Edit Delegate (Optimistic & Zero Lag)
  const handleEditDelegateSubmit = async (e) => {
    e.preventDefault();
    if (!editingDelegate) return;

    const targetId = editingDelegate.regId || editingDelegate.id;
    const rawFee = editingDelegate.registrationFee ?? editingDelegate.registration_fee;
    const parsedFee = rawFee !== undefined && rawFee !== "" && rawFee !== null
      ? Number(String(rawFee).replace(/[^0-9.]/g, ""))
      : undefined;
    const cleanFee = parsedFee !== undefined && Number.isFinite(parsedFee) && parsedFee >= 0 ? parsedFee : undefined;
    const updated = {
      ...editingDelegate,
      ...(cleanFee !== undefined ? { registrationFee: cleanFee, registration_fee: cleanFee } : {}),
      paymentVerified: editingDelegate.paymentStatus === "VERIFIED" ? "verified" : "Pending",
      updated_at: new Date().toISOString(),
    };

    // 1. Optimistic in-place update
    setRegistrations((prev) =>
      prev.map((d) => (d.regId === targetId || d.id === targetId ? updated : d))
    );
    if (viewingDossier && (viewingDossier.regId === targetId || viewingDossier.id === targetId)) {
      setViewingDossier(updated);
    }
    notify(`Updated record for ${editingDelegate.fullName}`);
    setEditingDelegate(null);

    // 2. Background sync
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_UPDATE_DELEGATE",
          
          regId: targetId,
          id: targetId,
          ...updated,
        }),
      });
      const data = await res.json();
      if (data.status !== "success") {
        notify(data.message || "Cloud update notice", "error");
      }
    } catch (err) {
      console.warn("Cloud update error:", err);
    }
  };

  // Quick Allot Modal Submit
  const handleQuickAllotSubmit = async (e) => {
    e.preventDefault();
    if (!allottingDelegate) return;
    const dbId = allottingDelegate.id || "";
    const targetId = allottingDelegate.regId || allottingDelegate.id;
    const targetEmail = allottingDelegate.email || "";
    const targetName = allottingDelegate.fullName || allottingDelegate.name || targetId;
    const chosenComm = String(allotForm.committee || "").trim();
    const chosenCountry = String(allotForm.country || "").trim() || "Delegate";
    const wantEmail = allotForm.sendEmail !== false;
    if (!chosenComm) {
      notify("Please select a committee to allot", "error");
      return;
    }

    // 1. Optimistic update (strictly match by unique DB id so colliding regIds never cross-update)
    setRegistrations((prev) =>
      prev.map((d) =>
        (dbId ? d.id === dbId : d.regId === targetId && (!targetEmail || (d.email || "").toLowerCase() === targetEmail.toLowerCase()))
          ? { ...d, allocatedCommittee: chosenComm, allocatedCountry: chosenCountry, status: "ALLOTTED" }
          : d
      )
    );
    setAllottingDelegate(null);

    // 2. Verified cloud sync
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_ALLOT_COMMITTEE",
          id: dbId || undefined,
          regId: targetId,
          email: targetEmail,
          fullName: targetName,
          committee: chosenComm,
          country: chosenCountry,
          sendEmail: wantEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status === "error") {
        notify(data.message || "Failed to save allocation to database", "error");
        return;
      }
      const mailNote = data.dispatchStatus ? ` · Email: ${data.dispatchStatus}` : "";
      notify(`Allotted ${chosenCountry} in ${chosenComm} to ${targetName}${mailNote}`);
      refreshLiveMatrix();
    } catch (err) {
      notify("Network error saving allocation — please refresh and retry", "error");
    }
  };

  // Delete Delegate (Complete Reset + Drive & Storage Wipe)
  const handleDeleteDelegate = async (regId, fullName, email = "", screenshotUrl = "") => {
    if (!window.confirm(`Permanently delete ${fullName || regId}? This will reset their registration state completely and wipe their uploaded payment proof from Drive/Storage.`)) return;

    const cleanEmail = (email || "").trim().toLowerCase();

    // 1. Optimistic filter across registrations & leads
    setRegistrations((prev) =>
      prev.filter(
        (d) =>
          d.regId !== regId &&
          d.id !== regId &&
          (cleanEmail ? (d.email || "").trim().toLowerCase() !== cleanEmail : true)
      )
    );
    if (cleanEmail) {
      setAbandonedLeads((prev) =>
        prev.filter((l) => (l.email || "").trim().toLowerCase() !== cleanEmail)
      );
    }
    notify(`Deleted ${fullName || regId} & wiped uploaded files`);

    // 2. Background sync
    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_DELETE_RECORD",
          
          recordId: regId,
          regId,
          email: cleanEmail,
          fileUrl: screenshotUrl,
          sheetName: "Registrations",
        }),
      });
    } catch (_) { }
  };

  // Delete Abandoned Lead (Optimistic & Zero Lag)
  const handleUpdateLead = async (lead, updates = {}) => {
    const key = lead.id || lead.leadId || lead.email || lead.phone;
    if (!key) return;
    setSavingLeadId(key);
    const nowIso = new Date().toISOString();
    const nextPatch = {
      ...(updates.leadStatus !== undefined ? { leadStatus: updates.leadStatus } : {}),
      ...(updates.adminNotes !== undefined ? { adminNotes: updates.adminNotes } : {}),
      ...(updates.followUpDate !== undefined ? { followUpDate: updates.followUpDate } : {}),
      ...(updates.markContacted || updates.leadStatus === "Contacted" ? { lastContactedAt: nowIso } : {}),
    };
    setAbandonedLeads((prev) =>
      prev.map((item) => {
        const itemKey = item.id || item.leadId || item.email || item.phone;
        return itemKey === key ? { ...item, ...nextPatch } : item;
      })
    );
    setViewingDraftLead((prev) => {
      if (!prev) return prev;
      const prevKey = prev.id || prev.leadId || prev.email || prev.phone;
      return prevKey === key ? { ...prev, ...nextPatch } : prev;
    });
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_UPDATE_LEAD",
          leadId: lead.id || lead.leadId || "",
          email: lead.email || "",
          phone: lead.phone || "",
          ...updates,
          ...(updates.leadStatus === "Contacted" ? { markContacted: true } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status === "error") {
        notify(json.message || "Failed to save lead update.", "error");
      } else {
        notify("Lead CRM updated.");
      }
    } catch (err) {
      notify(err?.message || "Network error saving lead.", "error");
    } finally {
      setSavingLeadId(null);
    }
  };

  const handleDeleteLead = async (leadId, email, fullName) => {
    if (!window.confirm(`Are you sure you want to delete lead ${fullName || email || leadId}?`)) return;

    // 1. Optimistic filter
    setAbandonedLeads((prev) => prev.filter((l) => (l.id !== leadId && l.leadId !== leadId) && (email ? (l.email || '').toLowerCase() !== email.toLowerCase() : true)));
    notify(`Deleted lead ${fullName || leadId}`);

    // 2. Background sync
    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DELETE_LEAD",
          
          leadId,
          email,
        }),
      });
    } catch (_) { }
  };

  // Clear Test Leads & Sample Records
  const handleClearTestLeads = async () => {
    if (!window.confirm("Purge all test leads and draft drop-offs containing test keywords?")) return;

    const testKeywords = ['test', 'example.com', 'asdf', 'qwerty', 'tester', 'placeholder'];
    setAbandonedLeads((prev) => prev.filter((l) => {
      const s = JSON.stringify(l).toLowerCase();
      return !testKeywords.some(k => s.includes(k)) && (l.email || l.phone || l.fullName);
    }));
    notify("Purging test data across Supabase & Google Sheets...");

    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CLEAR_TEST_LEADS",
          
        }),
      });
      const data = await res.json();
      notify(data.message || "Test data purged successfully");
      fetchAdminData(true);
    } catch (_) {
      notify("Failed to purge test data", "error");
    }
  };

  // Delegate Mutation: Verify Payment (Optimistic & Resilient)
  const handleVerifyPayment = async (regId, email, newStatus = "VERIFIED") => {
    const isVer = newStatus === "VERIFIED";
    const statusVal = isVer ? "VERIFIED" : "FAILED";
    const verifiedVal = isVer ? "verified" : "Failed";

    const matchesDel = (d) => {
      if (!d) return false;
      if (regId && (d.regId === regId || d.id === regId || d.delegateId === regId)) return true;
      if (email && d.email && d.email.trim().toLowerCase() === email.trim().toLowerCase()) return true;
      return false;
    };

    // 1. Optimistic update across all registrations
    setRegistrations((prev) =>
      prev.map((d) =>
        matchesDel(d)
          ? { ...d, paymentStatus: statusVal, paymentVerified: verifiedVal }
          : d
      )
    );

    // 2. Also update viewingDelegate if open
    setViewingDelegate((prev) =>
      prev && matchesDel(prev)
        ? { ...prev, paymentStatus: statusVal, paymentVerified: verifiedVal }
        : prev
    );

    notify(`Payment marked as ${statusVal} for ${regId || email}`);

    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          
          action: "ADMIN_VERIFY_PAYMENT",
          regId,
          email,
          paymentStatus: statusVal,
        }),
      });
      const data = await res.json();
      if (data && data.status === "success") {
        setRegistrations((prev) =>
          prev.map((d) =>
            matchesDel(d)
              ? { ...d, paymentStatus: statusVal, paymentVerified: verifiedVal }
              : d
          )
        );
        if (data.emailDispatched) {
          notify(data.message || `Payment marked ${statusVal} & email sent.`);
        } else {
          notify(
            `Payment saved as ${statusVal} in database.`,
            "info"
          );
        }
      }
    } catch (err) {
      notify("Failed to verify payment in cloud", "error");
    }
  };

  // Save Settings
  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_UPDATE_SETTINGS",
          settings: siteSettings,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status !== "error") {
        const savedSettings = json.settings ? { ...siteSettings, ...json.settings } : siteSettings;
        setSiteSettings(savedSettings);
        try {
          sessionStorage.removeItem("resolve_settings_cache_v2");
          sessionStorage.removeItem("resolve_settings_cache_v3");
          window.dispatchEvent(new CustomEvent("siteSettingsUpdated", { detail: savedSettings }));
        } catch (_) {}
        notify("Conference settings saved & published live.");
      } else {
        notify(json.message || "Failed to save settings to database.", "error");
      }
    } catch (err) {
      notify(err?.message || "Error saving settings", "error");
    } finally {
      setSettingsSaving(false);
    }
  };

  // Save Committee Capacities
  const handleSaveCapacities = async () => {
    setCapacitiesSaving(true);
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_COMMITTEE_CAPACITIES",
          
          capacities: committeeCapacities,
        }),
      });
      if (res.ok) {
        notify("Official committee capacities updated live!");
      }
    } catch (_) {
      notify("Failed to save capacities", "error");
    } finally {
      setCapacitiesSaving(false);
    }
  };

  // Upload Committee Resource Dossier
  const handleUploadDossier = async (e) => {
    e.preventDefault();
    if (!newDossierFile.title.trim() || !newDossierFile.url.trim()) {
      notify("Title and URL are required", "error");
      return;
    }
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPLOAD_COMMITTEE_FILE",
          
          ...newDossierFile,
        }),
      });
      if (res.ok) {
        notify(`Added resource to ${newDossierFile.committee}`);
        setCommitteeDocuments((prev) => {
          const list = prev[newDossierFile.committee] ? [...prev[newDossierFile.committee]] : [];
          list.push({ ...newDossierFile, id: `doc_${Date.now()}` });
          return { ...prev, [newDossierFile.committee]: list };
        });
        setNewDossierFile({ committee: "DISEC", title: "", url: "", type: "pdf" });
      }
    } catch (_) {
      notify("Failed to add resource document", "error");
    }
  };

  // Promote / Demote User Role
  const handleUpdateUserRole = async (email, newRole, id) => {
    setSiteUsers((prev) =>
      prev.map((u) => (u.email === email || u.id === id ? { ...u, role: newRole } : u))
    );
    notify(`Updated role to ${newRole} for ${email}`);
    try {
      await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_UPDATE_USER_ROLE",
          
          email,
          role: newRole,
          id,
        }),
      });
    } catch (_) { }
  };

  // Permanently Purge User Account and All Data
  const handleDeleteUser = async (email, id, name) => {
    if (
      !confirm(
        `Are you sure you want to permanently delete user "${name || email}"?\n\nThis will permanently purge their account, delegate applications, committee allocations, and all uploaded files. This action CANNOT be undone.`
      )
    ) {
      return;
    }
    setSiteUsers((prev) => prev.filter((u) => u.email !== email && u.id !== id));
    notify(`Purging user ${email}...`);
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADMIN_DELETE_USER",
          
          email,
          id,
        }),
      });
      const j = await res.json();
      if (j.status === "success") {
        notify(`User ${email} and all linked records permanently deleted.`);
        fetchAdminData(true);
      } else {
        notify(j.message || "Failed to purge user", "error");
      }
    } catch (_) {
      notify("Network error while purging user", "error");
    }
  };

  // Ultra-Fast QR / Barcode Scanner Check-In (Supports RESOLVE26:..., RESOLVE26|..., RESOLVE_PASS:..., RM-XXXX, Email, Phone)
  const handleExecuteScanCheckIn = async (scannedRaw) => {
    if (!scannedRaw || !scannedRaw.trim()) return;
    const clean = scannedRaw.trim();

    const tokens = clean.split(/[:|]/).map((t) => t.trim()).filter(Boolean);
    let candidateId = "";
    let candidateEmail = "";
    for (const tok of tokens) {
      if (tok.includes("@") && !candidateEmail) candidateEmail = tok.toLowerCase();
      else if (/^RM(?:26)?-[A-Z0-9-]+$/i.test(tok) && !candidateId) {
        candidateId = tok.toUpperCase().replace(/^RM26-DEL-/i, "RM-").replace(/^RM26-/i, "RM-");
      }
    }
    const targetId = candidateId || clean.replace(/^RM26-DEL-/i, "RM-");
    const qLower = targetId.toLowerCase();

    const matched = registrations.find((r) => {
      const rId = String(r.regId || r.id || "").toLowerCase().replace(/^rm26-del-/, "rm-");
      const rEm = String(r.email || "").toLowerCase();
      return (
        rId === qLower ||
        (candidateEmail && rEm === candidateEmail) ||
        rEm === clean.toLowerCase() ||
        String(r.fullName || "").toLowerCase() === clean.toLowerCase()
      );
    });

    const nowStr = new Date().toLocaleTimeString();
    const isLumen =
      matched &&
      (String(matched.regId || "").toUpperCase().startsWith("RM-LMN-") ||
        String(matched.paymentUTR || "").toUpperCase() === "LUMEN-ACQUIRED" ||
        String(matched.referral || "").toUpperCase() === "LUMEN-MUN" ||
        String(matched.transport || "").toLowerCase().includes("lumen"));
    const hasBusPass =
      matched &&
      !isLumen &&
      String(matched.transport || "").toLowerCase().startsWith("yes");

    const resolvedStatus = !matched
      ? "UNREGISTERED"
      : scannerMode === "BUS"
      ? hasBusPass
        ? "BUS_VALID"
        : "NO_TRANSPORT"
      : "VALID";

    playSuccessChime();

    const scanEntry = {
      id: `scan_${Date.now()}`,
      time: nowStr,
      code: targetId,
      delegate: matched || null,
      mode: scannerMode,
      day: scannerDay,
      action: scannerActionType,
      status: resolvedStatus,
    };

    setScanResult(scanEntry);
    setScanHistory((prev) => [scanEntry, ...prev.slice(0, 19)]);
    setScannerInput("");

    // Optimistically update attendance in state
    if (matched && (scannerMode === "GATE" || hasBusPass)) {
      const dayKey =
        scannerMode === "BUS"
          ? scannerDay === "Day 2"
            ? "busDay2"
            : "busDay1"
          : scannerDay === "Day 2"
          ? "checkInDay2"
          : scannerDay === "Day 3"
          ? "checkInDay3"
          : "checkInDay1";
      setRegistrations((prev) =>
        prev.map((d) => (d.regId === matched.regId ? { ...d, [dayKey]: "Present" } : d))
      );
    }

    // Async cloud dispatch (non-blocking)
    if (!matched || scannerMode === "GATE" || hasBusPass) {
      fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RECORD_CHECK_IN",
          
          scanMode: scannerMode,
          delegateId: matched?.regId || targetId,
          fullName: matched?.fullName || "",
          email: matched?.email || candidateEmail || "",
          day: scannerDay,
          actionType: scannerActionType,
        }),
      }).catch(() => {});
    }
  };

  // Send CRM Broadcast
  const handleSendCrm = async (e) => {
    e.preventDefault();
    if (!crmSubject.trim() || !crmMessageBody.trim()) {
      notify("Subject and Message body required", "error");
      return;
    }
    setCrmSending(true);
    try {
      const res = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          
          action: "DISPATCH_COMMUNICATION",
          recipientMode: crmRecipientMode,
          emailTo: crmEmailTo,
          subject: crmSubject,
          message: crmMessageBody,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === "success") {
        notify(data.message || "Email broadcast sent successfully!");
        setCrmMessageBody("");
      } else {
        notify(data.message || "Broadcast dispatch failed", "error");
      }
    } catch (err) {
      notify("Broadcast dispatch failed: " + err.message, "error");
    } finally {
      setCrmSending(false);
    }
  };

  // CSV Export
  const exportCsv = (data, filename) => {
    if (!data.length) {
      notify("No records to export", "error");
      return;
    }
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map((row) =>
      Object.values(row)
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([`${headers}\n${rows.join("\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filename}.csv`);
  };

  const exportToCSV = exportCsv;

  // Safe clipboard helper (shared across all admin tabs)
  const copyToClipboardSafe = async (val, label) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(val);
      } else {
        const ta = document.createElement("textarea");
        ta.value = val;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      notify(`Copied ${label}: ${val}`);
    } catch (_) {
      window.prompt(`Copy ${label}:`, val);
    }
  };

  // Counts for sidebar badges
  const navCounts = useMemo(
    () => ({
      delegates: registrations.filter((d) => !isLumenDelegate(d) && !isNorthfieldDelegate(d)).length,
      lumen: registrations.filter((d) => isLumenDelegate(d)).length,
      northfield: registrations.filter((d) => isNorthfieldDelegate(d)).length,
      socials: socialsPasses.length,
      delegations: delegations.length,
      leads: abandonedLeads.length,
      oc: ocApplications.length,
      applications: secApplications.length + ebApplications.length,
      transfers: transferRequests.filter((t) => t.status === "Pending Approval").length || transferRequests.length,
      reallocations: reallocationRequests.filter((r) => String(r.status || "PENDING").toUpperCase() === "PENDING").length || reallocationRequests.length,
      secretariatRoster: secretariatRoster.length,
      users: siteUsers.length,
    }),
    [registrations, socialsPasses, delegations, abandonedLeads, ocApplications, secApplications, ebApplications, transferRequests, reallocationRequests, secretariatRoster, siteUsers]
  );

  // Real Daily Delegates Intake Chart (actual delegates per IST calendar day, last 14 days)
  const dailyDelsChartConfig = useMemo(
    () => ({
      dels: { label: "Delegates / Day", color: "#ffffff" },
      verified: { label: "Verified / Day", color: "rgba(255, 255, 255, 0.45)" },
    }),
    []
  );

  const dynamicChartData = useMemo(() => {
    const resolveDels = registrations.filter((d) => !isLumenDelegate(d));
    const toIstDayKey = (ms) => {
      const dt = new Date(ms);
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(dt);
      const y = parts.find((p) => p.type === "year")?.value || "2026";
      const m = parts.find((p) => p.type === "month")?.value || "12";
      const d = parts.find((p) => p.type === "day")?.value || "01";
      return `${y}-${m}-${d}`;
    };

    const dayMap = new Map();
    resolveDels.forEach((r) => {
      const ms = parseDateMs(r.timestamp);
      const isoDay = toIstDayKey(ms || Date.now());
      if (!dayMap.has(isoDay)) {
        dayMap.set(isoDay, { dels: 0, verified: 0 });
      }
      const bucket = dayMap.get(isoDay);
      bucket.dels += 1;
      if (r.paymentStatus === "VERIFIED") bucket.verified += 1;
    });

    // Build continuous last 14 IST calendar days (including 0-delegate days so dips are visible)
    const now = Date.now();
    const series = [];
    for (let offset = 13; offset >= 0; offset--) {
      const dayMs = now - offset * 24 * 60 * 60 * 1000;
      const isoDay = toIstDayKey(dayMs);
      const bucket = dayMap.get(isoDay) || { dels: 0, verified: 0 };
      const label = new Date(`${isoDay}T12:00:00+05:30`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      series.push({
        day: label,
        isoDay,
        dels: bucket.dels,
        verified: bucket.verified,
      });
    }
    return series;
  }, [registrations]);

  // Overview Command Metrics (100% Real Live Financials, Headcount, Demand & Transport)
  const overviewMetrics = useMemo(() => {
    const resolveDels = registrations.filter((d) => !isLumenDelegate(d) && !isNorthfieldDelegate(d));
    const lumenDels = registrations.filter((d) => isLumenDelegate(d));
    const northfieldDels = registrations.filter((d) => isNorthfieldDelegate(d));
    const baseFee = Number(siteSettings.delegateFee || 2100);

    let verifiedRevenue = 0;
    let pendingRevenue = 0;
    resolveDels.forEach((d) => {
      const fee = Number(d.registrationFee || baseFee);
      if (d.paymentStatus === "VERIFIED") verifiedRevenue += fee;
      else pendingRevenue += fee;
    });
    northfieldDels.forEach((d) => {
      const fee = Number(d.registrationFee || 1800);
      if (d.paymentStatus === "VERIFIED") verifiedRevenue += fee;
      else pendingRevenue += fee;
    });
    socialsPasses.forEach((s) => {
      const fee = Number(s.registrationFee || 499);
      if (s.paymentStatus === "VERIFIED") verifiedRevenue += fee;
      else pendingRevenue += fee;
    });
    ocApplications.forEach((o) => {
      const tierStr = String(o.feeTier || o.paymentTier || "").toLowerCase();
      if (tierStr.includes("later") || tierStr.includes("exempt") || String(o.paymentUTR || "").toUpperCase().includes("LATER")) return;
      const fee = Number(o.feeAmount || (tierStr.includes("1,500") || tierStr.includes("1500") ? 1500 : tierStr.includes("1,000") || tierStr.includes("1000") ? 1000 : tierStr.includes("750") ? 750 : 0));
      if (fee > 0) {
        if (o.status === "Approved" || o.status === "Accepted") verifiedRevenue += fee;
        else pendingRevenue += fee;
      }
    });

    const delBusCount = resolveDels.filter((d) => String(d.transport || "").toLowerCase().startsWith("yes")).length;
    const ocBusCount = ocApplications.filter((o) => String(o.transportNeeded || o.transport || "").toLowerCase().startsWith("yes")).length;
    const socialsGroup30 = socialsPasses.filter((s) => {
      const t = String(s.transport || "").toLowerCase();
      return t.includes("30+") || t.includes("group");
    }).length;

    const pendingDelPayments = resolveDels.filter((d) => d.paymentStatus !== "VERIFIED").length;
    const pendingNorthfieldPayments = northfieldDels.filter((d) => d.paymentStatus !== "VERIFIED").length;
    const pendingSocialsPayments = socialsPasses.filter((s) => s.paymentStatus !== "VERIFIED").length;
    const unallocatedResolve = resolveDels.filter((d) => !d.allocatedCommittee).length;
    const unallocatedNorthfield = northfieldDels.filter((d) => !d.allocatedCommittee).length;
    const unallocatedLumen = lumenDels.filter((d) => !d.allocatedCommittee).length;
    const missingParentDels = resolveDels.filter((d) => !d.emergencyName && !d.emergencyPhone).length;
    const missingParentSocials = socialsPasses.filter((s) => !s.emergencyName && !s.emergencyPhone).length;
    const pendingOcs = ocApplications.filter((o) => o.status !== "Approved" && o.status !== "Accepted").length;
    const pendingTransfers = transferRequests.filter((t) => t.status === "Pending Approval").length;

    // Date-aware referral payout helper: Priority Round (< 14 Dec 2026 IST) keeps ₹400 pool; Round 1 uses ₹300 pool
    const ROUND_1_START_MS = new Date("2026-12-14T00:00:00+05:30").getTime();
    const getDelegateCommission = (r, cObj) => {
      const ts = new Date(r?.createdAt || r?.timestamp || 0).getTime();
      const isPriority = Number.isFinite(ts) && ts > 0 && ts < ROUND_1_START_MS;
      if (isPriority) {
        const paid = Number(r?.registrationFee || 0);
        const disc = paid > 0 ? Math.max(0, Math.min(400, 2500 - paid)) : Math.max(0, Math.min(400, Number(cObj?.discountAmount || 0)));
        return Math.max(0, 400 - disc);
      }
      const disc = Math.max(0, Math.min(300, Number(cObj?.discountAmount || 0)));
      return Math.max(0, 300 - disc);
    };

    // Top Referral Bringers (Secretariat & OC)
    const officialCodes = Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : [];
    const ownerStats = new Map();
    officialCodes.forEach((c) => {
      if (!c?.code || c.active === false) return;
      const codeUp = String(c.code).trim().toUpperCase();
      const ownerKey = String(c.ownerEmail || c.ownerName || c.ambassador || codeUp).toLowerCase();
      const ownerLabel = c.ownerName || c.ambassador || c.label || codeUp;
      const matched = resolveDels.filter((r) => String(r.referral || "").trim().toUpperCase() === codeUp);
      const verifiedRows = matched.filter((r) => r.paymentStatus === "VERIFIED");
      if (matched.length === 0) return;
      const prev = ownerStats.get(ownerKey) || { name: ownerLabel, codes: [], total: 0, verified: 0, payout: 0 };
      prev.codes.push(codeUp);
      prev.total += matched.length;
      prev.verified += verifiedRows.length;
      prev.payout += verifiedRows.reduce((s, r) => s + getDelegateCommission(r, c), 0);
      ownerStats.set(ownerKey, prev);
    });
    const topReferrers = Array.from(ownerStats.values())
      .sort((a, b) => b.verified - a.verified || b.total - a.total)
      .slice(0, 5);

    return {
      resolveDelsCount: resolveDels.length,
      lumenDelsCount: lumenDels.length,
      northfieldDelsCount: northfieldDels.length,
      verifiedRevenue,
      pendingRevenue,
      delBusCount,
      ocBusCount,
      socialsGroup30,
      pendingDelPayments,
      pendingNorthfieldPayments,
      pendingSocialsPayments,
      unallocatedResolve,
      unallocatedNorthfield,
      unallocatedLumen,
      missingParentDels,
      missingParentSocials,
      pendingOcs,
      pendingTransfers,
      topReferrers,
    };
  }, [registrations, socialsPasses, ocApplications, transferRequests, siteSettings]);

  // Live Committee Preference Popularity Stats (Resolve Delegates)
  const committeePreferenceStats = useMemo(() => {
    const normalizeComm = (raw) => {
      const s = String(raw || "").trim();
      if (!s) return "";
      const up = s.toUpperCase();
      if (up.includes("LOK SABHA")) return "Lok Sabha";
      if (up.includes("MARVEL")) return "Marvel";
      if (up.includes("UNCSW")) return "UNCSW";
      if (up.includes("UNHRC")) return "UNHRC";
      if (up.includes("DISEC")) return "DISEC";
      if (up === "IP" || up.includes("INTERNATIONAL PRESS")) return "";
      if (up === "IFI" || up.includes("INDIAN FILM")) return "";
      return "";
    };

    const map = new Map();
    const baseComms = ["UNCSW", "UNHRC", "DISEC", "Lok Sabha", "Marvel"];
    baseComms.forEach((c) => map.set(c, { committee: c, pref1: 0, pref2: 0, pref3: 0, total: 0, allotted: 0 }));

    registrations.forEach((d) => {
      if (isLumenDelegate(d)) return;
      const allocComm = normalizeComm(d.allocatedCommittee);
      if (allocComm && map.has(allocComm)) {
        map.get(allocComm).allotted += 1;
      }
      const p1 = normalizeComm(d.pref1_committee);
      const p2 = normalizeComm(d.pref2_committee);
      const p3 = normalizeComm(d.pref3_committee);
      const seen = new Set();
      [
        [p1, "pref1"],
        [p2, "pref2"],
        [p3, "pref3"],
      ].forEach(([name, field]) => {
        if (!name) return;
        if (!map.has(name)) {
          map.set(name, { committee: name, pref1: 0, pref2: 0, pref3: 0, total: 0 });
        }
        const entry = map.get(name);
        entry[field] += 1;
        if (!seen.has(name)) {
          entry.total += 1;
          seen.add(name);
        }
      });
    });

    return Array.from(map.values()).sort(
      (a, b) => b.pref1 - a.pref1 || b.total - a.total || a.committee.localeCompare(b.committee)
    );
  }, [registrations]);

  // Overview Stats (4 High-Signal Command KPIs)
  const liveStats = useMemo(() => {
    const topComm = committeePreferenceStats[0];
    return [
      {
        label: "Verified Revenue",
        value: `₹${overviewMetrics.verifiedRevenue.toLocaleString("en-IN")}`,
        hint: overviewMetrics.pendingRevenue > 0
          ? `₹${overviewMetrics.pendingRevenue.toLocaleString("en-IN")} pending verification`
          : "All paid passes settled",
        icon: BarChart3,
      },
      {
        label: "Total Attendees",
        value: String(registrations.length + socialsPasses.length + ocApplications.length),
        hint: `${overviewMetrics.resolveDelsCount} Resolve · ${overviewMetrics.lumenDelsCount} Lumen · ${socialsPasses.length} Socials · ${ocApplications.length} OC`,
        icon: Users,
      },
      {
        label: "Most Popular Committee",
        value: topComm?.committee || "—",
        hint: topComm ? `${topComm.pref1} first choices · ${topComm.total} total prefs` : "No preferences yet",
        icon: Award,
      },
      {
        label: "Bus Transport Needed",
        value: String(overviewMetrics.delBusCount + overviewMetrics.ocBusCount),
        hint: `${overviewMetrics.delBusCount} delegates · ${overviewMetrics.ocBusCount} OCs${overviewMetrics.socialsGroup30 ? ` · ${overviewMetrics.socialsGroup30} socials grp` : ""}`,
        icon: ClipboardList,
      },
    ];
  }, [overviewMetrics, committeePreferenceStats, registrations.length, socialsPasses.length, ocApplications.length]);

  // Deferred search queries for zero-lag 120fps typing
  const deferredSearchQuery = React.useDeferredValue(searchQuery);
  const deferredUserSearchQuery = React.useDeferredValue(userSearchQuery);

  // Filtered & Sorted Regular Delegates (Lumen delegates are separated into their own tab)

  const filteredDelegates = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();
    const list = registrations.filter((d) => {
      if (isLumenDelegate(d) || isNorthfieldDelegate(d)) return false;
      const matchSearch =
        !q ||
        (d.fullName || "").toLowerCase().includes(q) ||
        (d.email || "").toLowerCase().includes(q) ||
        (d.phone || "").toLowerCase().includes(q) ||
        (d.emergencyName || "").toLowerCase().includes(q) ||
        (d.emergencyPhone || "").toLowerCase().includes(q) ||
        (d.regId || "").toLowerCase().includes(q) ||
        (d.institution || "").toLowerCase().includes(q);

      const allocUp = String(d.allocatedCommittee || "").trim().toUpperCase();
      const matchComm =
        committeeFilter === "ALL" ||
        (committeeFilter === "UNALLOCATED" && !allocUp) ||
        allocUp === committeeFilter.toUpperCase();

      const prefTarget = prefCommitteeFilter.toUpperCase();
      const p1 = String(d.pref1_committee || "").trim().toUpperCase();
      const p2 = String(d.pref2_committee || "").trim().toUpperCase();
      const p3 = String(d.pref3_committee || "").trim().toUpperCase();
      const matchPref =
        prefCommitteeFilter === "ALL" ||
        (prefRankFilter === "1" && p1 === prefTarget) ||
        (prefRankFilter === "2" && p2 === prefTarget) ||
        (prefRankFilter === "3" && p3 === prefTarget) ||
        (prefRankFilter === "ANY" && (p1 === prefTarget || p2 === prefTarget || p3 === prefTarget));

      const cleanRef = String(d.referral || "").trim().toUpperCase();
      const hasReferral = Boolean(cleanRef && cleanRef !== "NONE" && cleanRef !== "N/A" && cleanRef !== "LUMEN-MUN");

      const matchPay =
        paymentFilter === "ALL" ||
        (paymentFilter === "VERIFIED" && d.paymentStatus === "VERIFIED") ||
        (paymentFilter === "PENDING" && d.paymentStatus !== "VERIFIED") ||
        (paymentFilter === "ORGANIC" && !hasReferral) ||
        (paymentFilter === "RESOLVE_DIRECT") ||
        (paymentFilter === "REFERRED" && hasReferral) ||
        (paymentFilter === "BUS" &&
          String(d.transport || "").toLowerCase().startsWith("yes"));

      return matchSearch && matchComm && matchPref && matchPay;
    });

    return list.sort((a, b) => {
      switch (delegateSortBy) {
        case "DATE_ASC": {
          const tA = parseDateMs(a.timestamp);
          const tB = parseDateMs(b.timestamp);
          return tA - tB;
        }
        case "DATE_DESC": {
          const tA = parseDateMs(a.timestamp);
          const tB = parseDateMs(b.timestamp);
          return tB - tA;
        }
        case "NAME_ASC":
          return (a.fullName || "").localeCompare(b.fullName || "");
        case "NAME_DESC":
          return (b.fullName || "").localeCompare(a.fullName || "");
        case "STATUS_UNALLOTTED": {
          const aAllotted = a.allocatedCommittee ? 1 : 0;
          const bAllotted = b.allocatedCommittee ? 1 : 0;
          return aAllotted - bAllotted;
        }
        case "STATUS_ALLOTTED": {
          const aAllotted = a.allocatedCommittee ? 1 : 0;
          const bAllotted = b.allocatedCommittee ? 1 : 0;
          return bAllotted - aAllotted;
        }
        case "PAYMENT_PENDING": {
          const aVer = a.paymentStatus === "VERIFIED" ? 1 : 0;
          const bVer = b.paymentStatus === "VERIFIED" ? 1 : 0;
          return aVer - bVer;
        }
        case "PAYMENT_VERIFIED": {
          const aVer = a.paymentStatus === "VERIFIED" ? 1 : 0;
          const bVer = b.paymentStatus === "VERIFIED" ? 1 : 0;
          return bVer - aVer;
        }
        case "COMMITTEE_ASC": {
          const cA = a.allocatedCommittee || "zzz";
          const cB = b.allocatedCommittee || "zzz";
          return cA.localeCompare(cB);
        }
        default:
          return 0;
      }
    });
  }, [registrations, deferredSearchQuery, committeeFilter, prefCommitteeFilter, prefRankFilter, paymentFilter, delegateSortBy]);

  // =========================================================================
  // LOGIN / LOCKED STATE
  // =========================================================================
  if (!isAdminUnlocked) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-black p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          {/* Emblem & Branding */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] mb-3">
              <img
                src="https://resolvemun.in/images/Logo.svg"
                alt="Emblem"
                className="h-7 w-7 object-contain filter brightness-110"
              />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white uppercase font-sans">
              Resolve MUN 2.0
            </h1>
            <p className="text-xs text-zinc-400 mt-1 font-mono uppercase tracking-wider">
              Secretariat Command Console
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder="resolve.mun@gmail.com"
                required
                className="w-full h-10 px-3 rounded-lg border border-white/15 bg-zinc-900/80 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/40 transition-colors font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                Admin Password
              </label>
              <input
                type="password"
                value={adminPinInput}
                onChange={(e) => setAdminPinInput(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full h-10 px-3 rounded-lg border border-white/15 bg-zinc-900/80 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/40 transition-colors font-mono"
              />
            </div>

            {adminPinError && (
              <div className="p-2.5 rounded-lg border border-red-500/20 bg-red-950/30 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{adminPinError}</span>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-10 bg-white hover:bg-zinc-200 text-black font-semibold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              Sign In to Console
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-mono">
              <span className="bg-zinc-950 px-2 text-zinc-500">Or authenticate via</span>
            </div>
          </div>

          {/* Google Auth Button */}
          <Button
            type="button"
            variant="outline"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="w-full h-10 border-white/15 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.4 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.99 0 12s.45 3.85 1.24 5.42l4.04-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.6 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{googleLoading ? "Verifying..." : "Google Admin Sign-In"}</span>
          </Button>

          <p className="mt-5 text-center text-[10px] text-zinc-500 font-mono">
            Authorized accounts: resolve.mun@gmail.com · munresolve@gmail.com
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN ADMIN CONSOLE (SHADCN APP1 MONOCHROME MINIMALIST)
  // =========================================================================
  return (
    <SidebarProvider>
      <App1Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={navCounts}
        onLogout={handleLogout}
      />

      <SidebarInset id="admin-console-root" className="min-w-0">
        <style>{`
          #admin-console-root,
          #admin-console-root h1,
          #admin-console-root h2,
          #admin-console-root h3,
          #admin-console-root h4,
          #admin-console-root h5,
          #admin-console-root h6,
          #admin-console-root p,
          #admin-console-root span,
          #admin-console-root a,
          #admin-console-root button,
          #admin-console-root label,
          #admin-console-root th,
          #admin-console-root td,
          #admin-console-root input,
          #admin-console-root select,
          #admin-console-root textarea {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            text-shadow: none !important;
            letter-spacing: normal;
          }
          #admin-console-root .font-mono {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
          }
          @keyframes adminTabFade {
            from {
              opacity: 0;
              transform: translate3d(0, 6px, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          @keyframes adminDrawerSlideIn {
            from {
              opacity: 0;
              transform: translate3d(28px, 0, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          .admin-tab-transition {
            animation: adminTabFade 160ms cubic-bezier(0.16, 1, 0.3, 1) both;
            will-change: transform, opacity;
          }
          .admin-drawer-transition {
            animation: adminDrawerSlideIn 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
            will-change: transform, opacity;
          }
          .admin-fast-row {
            content-visibility: auto;
            contain-intrinsic-size: 0 58px;
          }
        `}</style>

        {/* Sticky Minimal Header (Sidebar handles desktop navigation; mobile strip only shows < 768px) */}
        <header className="sticky top-0 z-30 border-b border-[#1a1a1a] bg-black">
          <div className="flex h-13 sm:h-14 items-center gap-3 px-3 sm:px-6">
            <SidebarTrigger aria-label="Toggle navigation" />
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="truncate text-xs sm:text-sm font-semibold text-white">
                Resolve MUN 2.0 Console
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-300 shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {siteSettings.roundName || "Round 1"} · ₹{Number(siteSettings.delegateFee || 2670).toLocaleString("en-IN")} · Max Pool ₹{Number(siteSettings.maxDiscount ?? 300).toLocaleString("en-IN")}
              </span>
              <span className="hidden xl:inline-block text-xs text-zinc-500">
                · 26–27 Dec 2026 · Northfield International School
              </span>
            </div>

            <div className="ml-auto flex items-center gap-2 shrink-0">
              {lastSyncTime && (
                <span className="hidden lg:inline-block text-[11px] text-zinc-500">
                  Synced {lastSyncTime}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchAdminData(true)}
                disabled={isLoading}
                className="h-7 px-2.5 gap-1.5 text-[11px] text-zinc-300 hover:text-white border-[#262626] bg-black cursor-pointer"
              >
                <RefreshCw className={cn("h-3 w-3", isLoading && "animate-spin")} />
                <span className="hidden sm:inline">Sync</span>
              </Button>
              <Avatar className="size-7">
                <AvatarImage
                  src={app1User.avatar}
                  alt="Admin"
                  className="object-[50%_15%]"
                />
                <AvatarFallback>RM</AvatarFallback>
              </Avatar>
            </div>
          </div>

          {/* Mobile-Only Quick-Switch Bar (Hidden on Desktop where the Left Sidebar is active) */}
          <nav className="md:hidden flex items-center gap-4 overflow-x-auto px-3 border-t border-[#141414] bg-[#030303] no-scrollbar">
            {[
              { id: "overview", label: "Overview" },
              { id: "delegates", label: "Delegates", count: navCounts.delegates },
              { id: "northfield", label: "Northfield", count: navCounts.northfield },
              { id: "allocations", label: "Allocations" },
              { id: "scanner", label: "Scanner" },
              { id: "secretariat", label: "Secretariat & OCs", count: navCounts.secretariatRoster },
              { id: "delegations", label: "Delegations", count: navCounts.delegations },
              { id: "leads", label: "Leads", count: navCounts.leads },
              { id: "oc", label: "OC Team", count: navCounts.oc },
              { id: "applications", label: "EB & Sec", count: navCounts.applications },
              { id: "transfers", label: "Transfers", count: navCounts.transfers },
              { id: "reallocations", label: "Reallocations", count: navCounts.reallocations },
              { id: "referrals", label: "Referrals" },
              { id: "users", label: "Accounts", count: navCounts.users },
              { id: "crm", label: "CRM" },
              { id: "settings", label: "Settings" },
            ].map((t) => {
              const isAct = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={cn(
                    "shrink-0 py-2.5 text-xs whitespace-nowrap cursor-pointer transition-colors border-b-2 flex items-center gap-1.5",
                    isAct
                      ? "border-white text-white font-semibold"
                      : "border-transparent text-zinc-500 hover:text-zinc-200 font-normal"
                  )}
                >
                  <span>{t.label}</span>
                  {typeof t.count === "number" && t.count > 0 && (
                    <span className={cn("text-[10px]", isAct ? "text-zinc-300" : "text-zinc-600")}>
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Global Banner Notification */}
        {bannerNotice && (
          <div
            className={cn(
              "px-4 py-2.5 text-xs font-medium flex items-center justify-between border-b transition-all",
              bannerNotice.type === "error"
                ? "bg-red-950/60 text-red-200 border-red-800/40"
                : "bg-emerald-950/60 text-emerald-200 border-emerald-800/40"
            )}
          >
            <div className="flex items-center gap-2">
              {bannerNotice.type === "error" ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{bannerNotice.text}</span>
            </div>
            <button
              onClick={() => setBannerNotice(null)}
              className="text-white/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Dynamic Main Workspace Content with Smooth Hardware-Accelerated Transitions */}
        <main key={activeTab} className="admin-tab-transition flex flex-1 flex-col gap-6 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {/* ===============================================================
              TAB: OVERVIEW
              =============================================================== */}
          {activeTab === "overview" && (
            <>
              {/* Stat Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {liveStats.map((stat) => (
                  <Card key={stat.label}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                        {stat.label}
                      </CardTitle>
                      <stat.icon
                        aria-hidden
                        className="size-4 text-zinc-400"
                      />
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold tabular-nums text-white">
                        {stat.value}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono mt-1">
                        {stat.hint}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Action Needed Queue — One-Click Jump to Real Tasks */}
              {(() => {
                const tasks = [
                  overviewMetrics.pendingDelPayments > 0 && {
                    label: `${overviewMetrics.pendingDelPayments} Pending Delegate Payment(s)`,
                    tone: "amber",
                    onClick: () => {
                      setPaymentFilter("PENDING");
                      setActiveTab("delegates");
                    },
                  },
                  overviewMetrics.pendingSocialsPayments > 0 && {
                    label: `${overviewMetrics.pendingSocialsPayments} Pending Socials Pass(es)`,
                    tone: "amber",
                    onClick: () => setActiveTab("socials"),
                  },
                  overviewMetrics.unallocatedResolve > 0 && {
                    label: `${overviewMetrics.unallocatedResolve} Unallocated Resolve Delegate(s)`,
                    tone: "zinc",
                    onClick: () => {
                      setDelegateSortBy("STATUS_UNALLOTTED");
                      setActiveTab("delegates");
                    },
                  },
                  overviewMetrics.unallocatedLumen > 0 && {
                    label: `${overviewMetrics.unallocatedLumen} Unallocated Lumen Delegate(s)`,
                    tone: "zinc",
                    onClick: () => setActiveTab("lumen"),
                  },
                  overviewMetrics.pendingNorthfieldPayments > 0 && {
                    label: `${overviewMetrics.pendingNorthfieldPayments} Pending Northfield Payment(s)`,
                    tone: "amber",
                    onClick: () => setActiveTab("northfield"),
                  },
                  overviewMetrics.unallocatedNorthfield > 0 && {
                    label: `${overviewMetrics.unallocatedNorthfield} Unallocated Northfield Delegate(s)`,
                    tone: "zinc",
                    onClick: () => setActiveTab("northfield"),
                  },
                  overviewMetrics.missingParentDels > 0 && {
                    label: `${overviewMetrics.missingParentDels} Delegate(s) Missing Parent Info`,
                    tone: "red",
                    onClick: () => setActiveTab("delegates"),
                  },
                  overviewMetrics.missingParentSocials > 0 && {
                    label: `${overviewMetrics.missingParentSocials} Socials Pass(es) Missing Parent Info`,
                    tone: "red",
                    onClick: () => setActiveTab("socials"),
                  },
                  overviewMetrics.pendingOcs > 0 && {
                    label: `${overviewMetrics.pendingOcs} Pending OC Approval(s)`,
                    tone: "amber",
                    onClick: () => setActiveTab("oc"),
                  },
                  overviewMetrics.pendingTransfers > 0 && {
                    label: `${overviewMetrics.pendingTransfers} Pending Pass Transfer(s)`,
                    tone: "amber",
                    onClick: () => setActiveTab("transfers"),
                  },
                ].filter(Boolean);

                if (tasks.length === 0) return null;
                return (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">Action Needed ({tasks.length})</CardTitle>
                      <CardDescription className="text-xs text-zinc-400">
                        Click any item to jump straight to the queue
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                      {tasks.map((t) => (
                        <button
                          key={t.label}
                          type="button"
                          onClick={t.onClick}
                          className={`px-3 py-1.5 rounded-md border text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            t.tone === "red"
                              ? "border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                              : t.tone === "amber"
                              ? "border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                              : "border-white/15 bg-zinc-900 text-zinc-200 hover:border-white/40 hover:text-white"
                          }`}
                        >
                          <span>{t.label}</span>
                          <ChevronRight className="h-3 w-3 opacity-70" />
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                );
              })()}

              {/* Real Daily Delegates Intake Chart (Per-Day Velocity, Last 14 Days IST) */}
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Daily Delegate Registrations
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400 mt-0.5">
                        {(() => {
                          const todayCount = dynamicChartData[dynamicChartData.length - 1]?.dels || 0;
                          const last7 = dynamicChartData.slice(-7);
                          const avg7 = (last7.reduce((a, b) => a + b.dels, 0) / Math.max(1, last7.length)).toFixed(1);
                          const peak = Math.max(0, ...dynamicChartData.map((d) => d.dels));
                          return `Resolve delegates per day (last 14 days IST) · Today: ${todayCount} · 7-day avg: ${avg7}/day · Peak: ${peak}`;
                        })()}
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCsv(registrations, "resolve_delegates")}
                      className="h-8 gap-1.5 text-xs text-zinc-300 border-white/15"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={dailyDelsChartConfig} className="h-64 w-full">
                    <AreaChart
                      data={dynamicChartData}
                      margin={{ left: 4, right: 4, top: 8 }}
                      accessibilityLayer
                    >
                      <defs>
                        <linearGradient id="app1Completed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#ffffff" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="day"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                      />
                      <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Area
                        dataKey="dels"
                        type="monotone"
                        stroke="#ffffff"
                        fill="url(#app1Completed)"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "#ffffff", strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: "#ffffff" }}
                      />
                      <Area
                        dataKey="verified"
                        type="monotone"
                        stroke="rgba(255, 255, 255, 0.45)"
                        strokeDasharray="4 4"
                        fill="none"
                        strokeWidth={1.5}
                      />
                    </AreaChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              {/* Committee Popularity & Top Referral Leaders (100% Real Live State) */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* 1. Committee Demand Ranking (Click to Filter Delegates) */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-sm font-semibold">
                          Committee Popularity &amp; 1st-Choice Demand
                        </CardTitle>
                        <CardDescription className="text-xs text-zinc-400">
                          Ranked by delegate 1st-choice preferences — click any committee to inspect
                        </CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab("delegates")}
                        className="h-7 text-[11px] gap-1 border-white/15 cursor-pointer"
                      >
                        <span>Filter</span>
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {committeePreferenceStats.map((st, idx) => {
                      const maxP1 = Math.max(1, committeePreferenceStats[0]?.pref1 || 1);
                      const pct = Math.round((st.pref1 / maxP1) * 100);
                      const allotted = registrations.filter(
                        (d) => !isLumenDelegate(d) && (d.allocatedCommittee || "").toUpperCase() === st.committee.toUpperCase()
                      ).length;
                      return (
                        <button
                          key={st.committee}
                          type="button"
                          onClick={() => {
                            setPrefCommitteeFilter(st.committee);
                            setPrefRankFilter("1");
                            setActiveTab("delegates");
                          }}
                          className="w-full text-left p-2.5 rounded-lg border border-white/5 bg-zinc-900/30 hover:border-white/25 transition-colors space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className={`font-mono text-[10px] ${idx === 0 && st.pref1 > 0 ? "text-emerald-400 font-bold" : "text-zinc-500"}`}>
                                #{idx + 1}
                              </span>
                              <span className="font-semibold text-white">{st.committee}</span>
                            </div>
                            <span className="font-mono text-[11px] text-zinc-300">
                              <strong className="text-white">{st.pref1}</strong> 1st · {st.total} any · {allotted} allotted
                            </span>
                          </div>
                          <Progress value={pct} className="h-1.5" />
                        </button>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* 2. Top Referral Leaderboard + Seat Matrix */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-sm font-semibold">
                          Top Referral Bringers &amp; Seat Fill
                        </CardTitle>
                        <CardDescription className="text-xs text-zinc-400">
                          Secretariat &amp; OC referral leaders by verified delegates
                        </CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab("referrals")}
                        className="h-7 text-[11px] gap-1 border-white/15 cursor-pointer"
                      >
                        <span>All Payouts</span>
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {overviewMetrics.topReferrers.length === 0 ? (
                      <div className="py-6 text-center text-xs text-zinc-500">
                        No Secretariat or OC referrals recorded yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/5 border border-white/10 rounded-lg overflow-hidden">
                        {overviewMetrics.topReferrers.map((ref, idx) => (
                          <div key={ref.name + idx} className="flex items-center justify-between px-3 py-2.5 bg-zinc-950/60 text-xs">
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                #{idx + 1} {ref.name}
                              </div>
                              <div className="text-[10px] font-mono text-zinc-500 truncate">
                                {ref.codes.join(", ")}
                              </div>
                            </div>
                            <div className="text-right font-mono shrink-0 ml-3">
                              <div className="text-white font-semibold">
                                {ref.verified}/{ref.total} verified
                              </div>
                              <div className="text-[10px] text-emerald-400">
                                ₹{ref.payout.toLocaleString("en-IN")} payout
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Compact Seat Fill Summary */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                          Committee Seat Occupancy
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("allocations")}
                          className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
                        >
                          Manage Caps
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {COMMITTEES_CONFIG.map((comm) => {
                          const maxCapacity = committeeCapacities[comm.id] ?? comm.totalSeats;
                          const occupied = registrations.filter(
                            (d) => (d.allocatedCommittee || "").toUpperCase() === comm.id.toUpperCase()
                          ).length;
                          const pct = Math.min(100, Math.round((occupied / maxCapacity) * 100));
                          return (
                            <div key={comm.id} className="p-2 rounded border border-white/5 bg-zinc-900/30">
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span className="text-white font-semibold truncate">{comm.id}</span>
                                <span className="text-zinc-400">{occupied}/{maxCapacity}</span>
                              </div>
                              <Progress value={pct} className="h-1 mt-1.5" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* DIRECT REGISTRATION & SPECIAL ONBOARDING LINKS */}
                <Card className="col-span-full">
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-white">
                          <Link2 className="size-4 text-zinc-400" />
                          Shareable Onboarding &amp; Registration Links
                        </CardTitle>
                      </div>
                      <Badge variant="outline" className="w-fit text-[10px] font-mono border-[#262626] text-zinc-300">
                        Direct Gateways Active
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {[
                        {
                          title: "1. Secretariat Members Portal",
                          badge: "Secretariat",
                          path: "/secretariat",
                          badgeColor: "bg-white text-black border-white font-bold",
                          desc: "Secretariat members sign in, enter allotted role & UPI, and create their ₹300 referral code",
                          whatsappText: "Resolve MUN 2.0 Secretariat Portal — Sign in here to enter your allotted role and set up your personal referral code (₹300 cash pool): https://resolvemun.in/secretariat",
                        },
                        {
                          title: "2. Google Forms OC Onboarding",
                          badge: "Existing OCs",
                          path: "/oc",
                          badgeColor: "bg-white text-black border-white font-bold",
                          desc: "OCs who registered via Google Forms sign in to enter their details & department into the database",
                          whatsappText: "Resolve MUN 2.0 Organizing Committee — If you registered via Google Forms, please sign in here to enter your OC details and department into the official database: https://resolvemun.in/oc",
                        },
                        {
                          title: "3. Acquired Lumen Delegates",
                          badge: "Lumen MUN",
                          path: "/lumen",
                          badgeColor: "bg-white text-black border-white font-bold",
                          desc: "Acquired Lumen MUN delegates claim their pass & choose 3 committees (No transport included)",
                          whatsappText: "Welcome to Resolve MUN 2.0 (Lumen MUN Transfer)! Sign in at the official Lumen Delegate Portal below to enter your details, choose your 3 committee preferences, and activate your QR Gate Pass: https://resolvemun.in/lumen",
                        },
                        {
                          title: "Individual Delegate",
                          badge: "Delegate",
                          path: "/register/delegate",
                          badgeColor: "bg-zinc-900 text-zinc-300 border-[#262626]",
                          desc: "Direct individual registration modal with committee preferences",
                          whatsappText: `Register as an official Delegate for Resolve MUN 2.0 (26, 27 December 2026 at Northfield International School) here: https://resolvemun.in/register/delegate`,
                        },
                        {
                          title: "School Delegation (8+)",
                          badge: "Min 8 · ₹15k CP",
                          path: "/delegation",
                          badgeColor: "bg-zinc-900 text-zinc-300 border-[#262626]",
                          desc: "Delegation rules, ₹15,000 Best Delegation prize & team list deadline",
                          whatsappText: "Resolve MUN 2.0 Delegation Info (Min 8 delegates · ₹15,000 Best Delegation Cash Prize): https://resolvemun.in/delegation",
                        },
                        {
                          title: "Gate & Bus QR Scanner",
                          badge: "Desk & Bus",
                          path: "/scan",
                          badgeColor: "bg-zinc-900 text-zinc-300 border-[#262626]",
                          desc: "Live QR camera scanner for Venue Gate Check-In and Bus Transport Boarding",
                          whatsappText: "Resolve MUN 2.0 Gate & Bus QR Scanner: https://resolvemun.in/scan",
                        },
                      ].map((linkItem) => {
                        const fullUrl = `https://resolvemun.in${linkItem.path}`;
                        return (
                          <div
                            key={linkItem.path}
                            className="p-3 rounded-xl border border-white/10 bg-zinc-900/60 hover:border-white/20 transition-all flex flex-col justify-between space-y-2.5"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1.5 mb-1">
                                <span className="text-xs font-semibold text-white tracking-wide">
                                  {linkItem.title}
                                </span>
                                <Badge variant="outline" className={`text-[9px] font-mono px-1.5 py-0 border ${linkItem.badgeColor}`}>
                                  {linkItem.badge}
                                </Badge>
                              </div>
                              <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2">
                                {linkItem.desc}
                              </p>
                            </div>
                            <div className="space-y-1.5 pt-1 border-t border-white/5">
                              <div className="text-[10px] font-mono text-zinc-300 truncate bg-black/50 px-2 py-1 rounded border border-white/5 select-all">
                                {fullUrl}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 flex-1 text-[11px] border-white/10 bg-zinc-950 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                                  onClick={() => {
                                    navigator.clipboard.writeText(fullUrl);
                                    if (typeof window !== "undefined" && window.showCustomAlert) {
                                      window.showCustomAlert(`Copied ${linkItem.title} link!`, "success");
                                    } else {
                                      alert(`Copied: ${fullUrl}`);
                                    }
                                  }}
                                >
                                  <Copy className="size-3 mr-1" />
                                  Copy Link
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-[11px] border-emerald-500/20 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 cursor-pointer"
                                  onClick={() => {
                                    window.open(`https://wa.me/?text=${encodeURIComponent(linkItem.whatsappText)}`, "_blank");
                                  }}
                                  title="Share on WhatsApp"
                                >
                                  <ExternalLink className="size-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {/* ===============================================================
              TAB: DELEGATES (INDIVIDUAL REGISTRATIONS)
              =============================================================== */}
          {activeTab === "delegates" && (
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      Individual Delegate Registrations ({filteredDelegates.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Allocate committees & portfolios, verify payment UTRs, and dispatch passes
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          const res = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "RECALIBRATE_DELEGATE_FEES" }),
                          });
                          const j = await res.json();
                          if (res.ok && j.status === "success") {
                            notify(j.message || "Recalibrated delegate fees.");
                            fetchAdminData(true);
                          } else {
                            notify(j.message || "Recalibration failed.", "error");
                          }
                        } catch (e) {
                          notify(e.message || "Recalibration error.", "error");
                        }
                      }}
                      className="h-8 gap-1.5 text-xs border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                      title="Recalculate every delegate's fee based on their exact payment date & referral code"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Recalibrate Fees
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setIsAddModalOpen(true)}
                      className="h-8 gap-1.5 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Delegate
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCsv(filteredDelegates, "delegates")}
                      className="h-8 gap-1.5 text-xs border-white/15 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                  </div>
                </div>

                {/* Committee Preference Popularity Ranking (Click to Filter) */}
                {committeePreferenceStats.length > 0 && (
                  <div className="pt-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono uppercase tracking-wider text-zinc-400">
                          Quick Committee View · Click any committee to view{" "}
                          <strong className="text-white">Allotted Delegates</strong>
                        </span>
                      </div>
                      {(committeeFilter !== "ALL" || prefCommitteeFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setCommitteeFilter("ALL");
                            setPrefCommitteeFilter("ALL");
                            setPrefRankFilter("ANY");
                          }}
                          className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
                        >
                          Clear committee filter
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {committeePreferenceStats.slice(0, 5).map((stat) => {
                        const isSelected = committeeFilter.toUpperCase() === stat.committee.toUpperCase();
                        return (
                          <button
                            key={stat.committee}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setCommitteeFilter("ALL");
                              } else {
                                setCommitteeFilter(stat.committee);
                                setPrefCommitteeFilter("ALL");
                                setPrefRankFilter("ANY");
                              }
                            }}
                            className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                              isSelected
                                ? "border-white bg-white/10"
                                : "border-[#1f1f24] bg-[#08080a] hover:border-zinc-600"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-white truncate">{stat.committee}</span>
                              <span className={`text-[10px] font-mono ${isSelected ? "text-emerald-400 font-bold" : "text-emerald-400/80"}`}>
                                {stat.allotted || 0} allotted
                              </span>
                            </div>
                            <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                              <span className="text-[11px] text-zinc-400">{stat.pref1} 1st · {stat.total} prefs</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Filter & Sort Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="text"
                      placeholder="Search by name, email, phone, ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-white/10 bg-zinc-900/60 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
                    />
                  </div>

                  <select
                    value={committeeFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCommitteeFilter(val);
                      if (val !== "ALL") {
                        setPrefCommitteeFilter("ALL");
                        setPrefRankFilter("ANY");
                      }
                    }}
                    className="h-8 px-2.5 rounded-lg border border-white/10 bg-zinc-900/60 text-xs text-white focus:outline-none"
                  >
                    <option value="ALL">Allotted: All</option>
                    <option value="UNALLOCATED">Allotted: Unallocated Only</option>
                    {COMMITTEES.map((c) => (
                      <option key={c} value={c}>Allotted: {c}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={prefCommitteeFilter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrefCommitteeFilter(val);
                        if (val !== "ALL") {
                          setCommitteeFilter("ALL");
                        }
                      }}
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-white/10 bg-zinc-900/60 text-xs text-white focus:outline-none"
                    >
                      <option value="ALL">Preference: All</option>
                      {committeePreferenceStats.map((st) => (
                        <option key={st.committee} value={st.committee}>
                          Pref: {st.committee} ({st.pref1} 1st / {st.total})
                        </option>
                      ))}
                    </select>
                    {prefCommitteeFilter !== "ALL" && (
                      <select
                        value={prefRankFilter}
                        onChange={(e) => setPrefRankFilter(e.target.value)}
                        className="h-8 px-2 rounded-lg border border-white/20 bg-black text-[11px] font-mono text-white focus:outline-none shrink-0"
                        title="Preference rank"
                      >
                        <option value="ANY">1–3</option>
                        <option value="1">1st</option>
                        <option value="2">2nd</option>
                        <option value="3">3rd</option>
                      </select>
                    )}
                  </div>

                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                    className="h-8 px-2.5 rounded-md border border-[#262626] bg-black text-xs text-white focus:outline-none"
                  >
                    <option value="ALL">All Delegates</option>
                    <option value="ORGANIC">Organic Delegates Only</option>
                    <option value="REFERRED">Referred Delegates Only</option>
                    <option value="VERIFIED">Verified Only</option>
                    <option value="PENDING">Pending Only</option>
                    <option value="BUS">Bus Transport Opted Only</option>
                  </select>

                  <select
                    value={delegateSortBy}
                    onChange={(e) => setDelegateSortBy(e.target.value)}
                    className="h-8 px-2.5 rounded-lg border border-white/10 bg-zinc-900/60 text-xs text-white focus:outline-none font-sans"
                  >
                    <option value="DATE_DESC">Date: Newest First</option>
                    <option value="DATE_ASC">Date: Oldest First</option>
                    <option value="NAME_ASC">Name: A to Z</option>
                    <option value="NAME_DESC">Name: Z to A</option>
                    <option value="STATUS_UNALLOTTED">Unallocated First</option>
                    <option value="STATUS_ALLOTTED">Allocated First</option>
                    <option value="PAYMENT_PENDING">Pending Payment First</option>
                    <option value="PAYMENT_VERIFIED">Verified Payment First</option>
                    <option value="COMMITTEE_ASC">Committee: Alphabetical</option>
                  </select>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-y border-[#1a1a1a] bg-[#050505] text-zinc-500 font-mono text-[10px] uppercase select-none">
                        <th
                          className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                          onClick={() => setDelegateSortBy((prev) => (prev === "DATE_DESC" ? "DATE_ASC" : "DATE_DESC"))}
                          title="Click to toggle date sort"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>ID / Date</span>
                            {delegateSortBy === "DATE_DESC" && <ChevronDown className="h-3 w-3 text-white" />}
                            {delegateSortBy === "DATE_ASC" && <ChevronUp className="h-3 w-3 text-white" />}
                            {!delegateSortBy.startsWith("DATE") && <ArrowUpDown className="h-3 w-3 text-zinc-700" />}
                          </div>
                        </th>
                        <th
                          className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                          onClick={() => setDelegateSortBy((prev) => (prev === "NAME_ASC" ? "NAME_DESC" : "NAME_ASC"))}
                          title="Click to toggle name sort"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Delegate &amp; School</span>
                            {delegateSortBy === "NAME_ASC" && <ChevronUp className="h-3 w-3 text-white" />}
                            {delegateSortBy === "NAME_DESC" && <ChevronDown className="h-3 w-3 text-white" />}
                            {!delegateSortBy.startsWith("NAME") && <ArrowUpDown className="h-3 w-3 text-zinc-700" />}
                          </div>
                        </th>
                        <th className="px-4 py-3">Preferences (1 · 2 · 3)</th>
                        <th className="px-4 py-3">Contact &amp; Parent</th>
                        <th
                          className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                          onClick={() => setDelegateSortBy((prev) => (prev === "STATUS_UNALLOTTED" ? "STATUS_ALLOTTED" : "STATUS_UNALLOTTED"))}
                          title="Click to toggle allocation sort"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Allocation</span>
                            {delegateSortBy === "STATUS_UNALLOTTED" && <ChevronUp className="h-3 w-3 text-white" />}
                            {delegateSortBy === "STATUS_ALLOTTED" && <ChevronDown className="h-3 w-3 text-white" />}
                            {!delegateSortBy.startsWith("STATUS") && <ArrowUpDown className="h-3 w-3 text-zinc-700" />}
                          </div>
                        </th>
                        <th
                          className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                          onClick={() => setDelegateSortBy((prev) => (prev === "PAYMENT_PENDING" ? "PAYMENT_VERIFIED" : "PAYMENT_PENDING"))}
                          title="Click to toggle payment sort"
                        >
                          <div className="flex items-center gap-1.5">
                            <span>Payment UTR</span>
                            {delegateSortBy === "PAYMENT_PENDING" && <ChevronUp className="h-3 w-3 text-white" />}
                            {delegateSortBy === "PAYMENT_VERIFIED" && <ChevronDown className="h-3 w-3 text-white" />}
                            {!delegateSortBy.startsWith("PAYMENT") && <ArrowUpDown className="h-3 w-3 text-zinc-700" />}
                          </div>
                        </th>
                        <th className="px-3 py-3 text-right sticky right-0 z-10 bg-[#050505] border-l border-[#141414]">Actions</th>
                      </tr>
                    </thead>
                    <tbody
                      key={`${committeeFilter}|${prefCommitteeFilter}|${prefRankFilter}|${paymentFilter}|${delegateSortBy}`}
                      className="divide-y divide-[#141414] font-sans"
                    >
                      {filteredDelegates.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-zinc-500 text-xs">
                            No delegates matching the filter criteria.
                          </td>
                        </tr>
                      ) : (
                        (() => {
                          const ROUND_1_START_MS = new Date("2026-12-14T00:00:00+05:30").getTime();
                          const FS1_START_MS = Date.parse("2026-12-15T14:30:00.000Z"); // 15 Dec 8:00 PM IST
                          const FS1_END_MS = Date.parse("2026-12-16T14:45:00.000Z");   // 16 Dec 8:15 PM IST
                          const ROUND_3_START_MS = Date.parse("2026-12-18T09:30:00.000Z"); // 18 Dec 3:00 PM IST
                          const FS2_START_MS = Date.parse("2026-12-18T10:25:00.000Z"); // 18 Dec 3:55 PM IST
                          const FS2_END_MS = Date.parse("2026-12-18T14:35:00.000Z");   // 18 Dec 8:05 PM IST
                          const SPECIAL_2100_START_MS = Date.parse("2026-12-19T15:30:00.000Z"); // 19 Dec 9:00 PM IST
                          const isDateSorted = delegateSortBy === "DATE_DESC" || delegateSortBy === "DATE_ASC";
                          let lastWindowKey = "";

                          const getWindowMeta = (ts) => {
                            if (Number.isFinite(ts) && ts >= SPECIAL_2100_START_MS) {
                              return { key: "SP2100", label: "Special Offer · ₹2,100 Flat · No Discount Codes (From 19 Dec, 9 PM IST)", base: 2100, allowRef: false, tone: "emerald" };
                            }
                            if (Number.isFinite(ts) && ts >= FS2_START_MS && ts <= FS2_END_MS) {
                              return { key: "FS2", label: "2K Followers Flash Sale · ₹2,500 Flat · No Discount Codes (18 Dec, 4–8 PM IST)", base: 2500, allowRef: false, tone: "amber" };
                            }
                            if (Number.isFinite(ts) && ts >= ROUND_3_START_MS) {
                              return { key: "R3", label: "Round 3 · ₹2,999 Base · Max Pool ₹300 (18–19 Dec 2026)", base: 2999, allowRef: true, tone: "purple" };
                            }
                            if (Number.isFinite(ts) && ts >= FS1_START_MS && ts <= FS1_END_MS) {
                              return { key: "FS1", label: "24-Hr Flash Sale · ₹2,300 Flat · No Discount Codes (15–16 Dec 2026)", base: 2300, allowRef: false, tone: "amber" };
                            }
                            if (Number.isFinite(ts) && ts >= ROUND_1_START_MS) {
                              return { key: "R1", label: "Round 1 · ₹2,670 Base · Max Pool ₹300 (14–18 Dec 2026)", base: 2670, allowRef: true, tone: "emerald" };
                            }
                            return { key: "PRIO", label: "Priority Round · Archived Pricing (₹2,500 Base · Before 14 Dec 2026)", base: 2500, allowRef: true, tone: "zinc" };
                          };

                          const extractPaymentTs = (utrStr, fallbackIso) => {
                            const m = String(utrStr || "").trim().toUpperCase().match(/^T(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
                            if (m) {
                              const [, yy, mm, dd, hh, mi, ss] = m;
                              const mo = Number(mm), da = Number(dd), hr = Number(hh), mn = Number(mi), sc = Number(ss);
                              if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31 && hr <= 23 && mn <= 59 && sc <= 59) {
                                const parsed = Date.parse(`20${yy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:30`);
                                if (Number.isFinite(parsed)) return parsed;
                              }
                            }
                            return new Date(fallbackIso || 0).getTime();
                          };

                          const sortedForRender = isDateSorted
                            ? [...filteredDelegates].sort((a, b) => {
                                const ta = extractPaymentTs(a.paymentUTR, a.createdAt || a.timestamp);
                                const tb = extractPaymentTs(b.paymentUTR, b.createdAt || b.timestamp);
                                return delegateSortBy === "DATE_ASC" ? ta - tb : tb - ta;
                              })
                            : filteredDelegates;

                          return sortedForRender.map((d, rowIdx) => {
                            const regTs = extractPaymentTs(d.paymentUTR, d.createdAt || d.timestamp);
                            const win = getWindowMeta(regTs);
                            const showWindowHeader = isDateSorted && win.key !== lastWindowKey;
                            if (showWindowHeader) lastWindowKey = win.key;

                            const isLumen =
                              String(d.regId || "").toUpperCase().startsWith("RM-LMN-") ||
                              String(d.paymentUTR || "").toUpperCase() === "LUMEN-ACQUIRED" ||
                              String(d.referral || "").toUpperCase() === "LUMEN-MUN";
                            const busLabel = isLumen
                              ? "No Bus (Lumen)"
                              : d.transport && d.transport !== "No"
                              ? "Bus Opted"
                              : "Self Commute";
                            const baseFeeNum = win.base;
                            const refUsed = String(d.referral || d.referralCode || "").trim().toUpperCase();
                            const cleanRefUsed = refUsed && refUsed !== "NONE" && refUsed !== "N/A" && refUsed !== "LUMEN-MUN" ? refUsed : "";
                            const refMatch = win.allowRef && cleanRefUsed
                              ? (Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : []).find(
                                  (c) => String(c.code || "").trim().toUpperCase() === cleanRefUsed
                                )
                              : null;
                            const savedFee = d.registrationFee ? Number(d.registrationFee) : 0;
                            const refDiscount = isLumen || !win.allowRef
                              ? 0
                              : refMatch
                              ? Math.max(
                                  0,
                                  Number(
                                    refMatch.discountAmount !== undefined && refMatch.discountAmount !== ""
                                      ? refMatch.discountAmount
                                      : refMatch.finalFee !== undefined
                                      ? baseFeeNum - Number(refMatch.finalFee)
                                      : 0
                                  )
                                )
                              : savedFee > 0 && savedFee < baseFeeNum
                              ? Math.max(0, baseFeeNum - savedFee)
                              : 0;
                            const expectedFee = isLumen
                              ? 0
                              : savedFee > 0
                              ? savedFee
                              : Math.max(0, baseFeeNum - refDiscount);

                            return (
                              <React.Fragment key={`${d.id || d.regId}-${rowIdx}`}>
                                {showWindowHeader && (
                                  <tr
                                    className={
                                      win.tone === "amber"
                                        ? "bg-amber-950/25 border-y border-amber-500/30"
                                        : win.tone === "purple"
                                        ? "bg-purple-950/25 border-y border-purple-500/30"
                                        : win.tone === "emerald"
                                        ? "bg-emerald-950/25 border-y border-emerald-500/30"
                                        : "bg-zinc-900/70 border-y border-white/15"
                                    }
                                  >
                                    <td colSpan={7} className="px-3 py-2">
                                      <div className="flex items-center gap-2.5">
                                        <span
                                          className={
                                            win.tone === "amber"
                                              ? "h-2 w-2 rounded-full bg-amber-400 shrink-0"
                                              : win.tone === "purple"
                                              ? "h-2 w-2 rounded-full bg-purple-400 shrink-0"
                                              : win.tone === "emerald"
                                              ? "h-2 w-2 rounded-full bg-emerald-400 shrink-0"
                                              : "h-2 w-2 rounded-full bg-zinc-400 shrink-0"
                                          }
                                        />
                                        <span
                                          className={
                                            win.tone === "amber"
                                              ? "text-[11px] font-mono font-bold uppercase tracking-widest text-amber-300"
                                              : win.tone === "purple"
                                              ? "text-[11px] font-mono font-bold uppercase tracking-widest text-purple-300"
                                              : win.tone === "emerald"
                                              ? "text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-300"
                                              : "text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-300"
                                          }
                                        >
                                          {win.label}
                                        </span>
                                        <div className="h-px flex-1 bg-white/15" />
                                      </div>
                                    </td>
                                  </tr>
                                )}
                                <tr
                                  onClick={() => setViewingDossier(d)}
                                  className="admin-fast-row hover:bg-white/[0.025] transition-colors cursor-pointer group"
                                >
                              {/* 1. ID / Date */}
                              <td className="px-3 py-3.5 whitespace-nowrap align-top">
                                <span className="font-mono text-xs font-semibold text-white block">
                                  {d.regId}
                                </span>
                                <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">
                                  {formatDisplayDate(d.timestamp)}
                                </span>
                                {isLumen && (
                                  <span className="text-[10px] font-mono text-zinc-400 block mt-0.5">
                                    Lumen Transfer
                                  </span>
                                )}
                              </td>

                              {/* 2. Delegate Name & School (Pure Typography — Zero Pills) */}
                              <td className="px-3 py-3.5 align-top">
                                <span className="font-semibold text-white group-hover:underline block">
                                  {d.fullName}
                                </span>
                                <span className="text-[11px] text-zinc-400 block truncate max-w-[190px] mt-0.5">
                                  {d.institution || "Independent"} · Grade {d.grade || "—"}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                                  DOB: {d.dob || "—"} · {busLabel}
                                  {d.experience ? ` · Exp: ${d.experience.length > 18 ? d.experience.slice(0, 16) + "…" : d.experience}` : ""}
                                </span>
                              </td>

                              {/* 3. Preferences (1 · 2 · 3) — Clean Typographic Lines, Zero Colored Pills */}
                              <td className="px-3 py-3.5 align-top">
                                <div className="space-y-0.5 text-[11px] font-mono leading-snug">
                                  {[1, 2, 3].map((n) => {
                                    const cm = d[`pref${n}_committee`];
                                    const ct = d[`pref${n}_country`];
                                    if (!cm) return null;
                                    return (
                                      <div
                                        key={n}
                                        className="truncate max-w-[180px] text-zinc-300"
                                        title={`Choice ${n}: ${cm}${ct ? " — " + ct : ""}`}
                                      >
                                        <span className="text-zinc-600">{n}.</span>{" "}
                                        <span className="text-zinc-100 font-medium">{cm}</span>
                                        {ct ? <span className="text-zinc-500"> · {ct}</span> : ""}
                                      </div>
                                    );
                                  })}
                                  {!d.pref1_committee && !d.pref2_committee && !d.pref3_committee && (
                                    <span className="text-zinc-600">—</span>
                                  )}
                                </div>
                              </td>

                              {/* 4. Contact & Parent Emergency Info */}
                              <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                <span className="text-zinc-200 block font-mono text-[11px] truncate max-w-[165px]" title={d.email}>
                                  {d.email}
                                </span>
                                <a
                                  href={`https://wa.me/91${String(d.phone || "").replace(/[^0-9]/g, "")}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-zinc-400 hover:text-white transition-colors text-[11px] font-mono block mt-0.5"
                                >
                                  +91 {d.phone || "—"}
                                </a>
                                {(d.emergencyName || d.emergencyPhone) ? (
                                  <span className="text-[10px] font-mono text-zinc-500 block mt-0.5 truncate max-w-[190px]" title={`Parent: ${d.emergencyName || "—"} (${d.emergencyPhone || "—"})`}>
                                    Parent: {d.emergencyName || "—"}{d.emergencyPhone ? ` · ${d.emergencyPhone}` : ""}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-[10px] font-mono text-red-400">
                                    <AlertCircle className="h-3 w-3 shrink-0" />
                                    Missing Parent Info
                                  </span>
                                )}
                              </td>

                              {/* 5. Assigned Committee & Portfolio (Pure Typography — No Pill) */}
                              <td className="px-3 py-3.5 align-top" onClick={(e) => e.stopPropagation()}>
                                {d.allocatedCommittee ? (
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono text-xs font-bold text-white">
                                        {d.allocatedCommittee}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleClearAllocation(d.regId || d.id, d.fullName || d.name, d.email, d.id)}
                                        title="Clear Allocation"
                                        className="text-zinc-600 hover:text-red-400 p-0.5 rounded cursor-pointer transition-colors"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                    <span className="block text-[11px] text-zinc-400 truncate max-w-[160px] mt-0.5">
                                      {d.allocatedCountry || "General Delegate"}
                                    </span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAllottingDelegate(d);
                                      setAllotForm({
                                        committee: d.pref1_committee || "DISEC",
                                        country: (d.pref1_country || "").split("/")[0]?.trim() || "",
                                        sendEmail: false,
                                      });
                                    }}
                                    className="text-[11px] font-mono text-zinc-500 hover:text-white underline decoration-zinc-700 underline-offset-2 cursor-pointer"
                                  >
                                    + Assign
                                  </button>
                                )}
                              </td>

                              {/* 6. Payment UTR & Typographic Status Dot (Zero Colored Pill Boxes) */}
                              <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs font-semibold text-white">
                                    {isLumen ? "Lumen Pass" : `₹${expectedFee.toLocaleString("en-IN")}`}
                                  </span>
                                  {cleanRefUsed && (
                                    <span className="font-mono text-[10px] text-emerald-400">
                                      · {cleanRefUsed}{refDiscount > 0 ? ` (−₹${refDiscount})` : ""}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-mono text-[11px] text-zinc-400">
                                    {d.paymentUTR || "OFFLINE"}
                                  </span>
                                  {d.paymentUTR && (
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(d.paymentUTR);
                                        notify(`Copied UTR: ${d.paymentUTR}`);
                                      }}
                                      title="Copy UTR"
                                      className="text-zinc-600 hover:text-white cursor-pointer"
                                    >
                                      <Copy className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <div className="flex items-center gap-2.5 mt-1 text-[11px] font-mono">
                                  {d.paymentStatus === "VERIFIED" ? (
                                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                      Verified
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 text-amber-400">
                                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                      Pending
                                    </span>
                                  )}
                                  {d.paymentScreenshotURL ? (
                                    <button
                                      onClick={() => openScreenshotLightbox(d.paymentScreenshotURL, d)}
                                      className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                                      title="View Payment Proof"
                                    >
                                      Proof
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const url = window.prompt(`Paste Payment Screenshot / Drive URL for ${d.name || d.fullName} (${d.regId}):`);
                                        if (url && url.trim()) {
                                          handleUpdateProofUrl(d.regId, url.trim());
                                        }
                                      }}
                                      className="text-zinc-600 hover:text-zinc-400 cursor-pointer"
                                      title="Attach receipt link manually"
                                    >
                                      +Proof
                                    </button>
                                  )}
                                </div>
                              </td>

                              {/* 7. Actions */}
                              <td className="px-3 py-3.5 text-right whitespace-nowrap align-top sticky right-0 z-10 bg-[#050505] group-hover:bg-[#0c0c0c] border-l border-[#141414]" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-1">
                                  {d.paymentStatus !== "VERIFIED" && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleVerifyPayment(d.regId, d.email, "VERIFIED")}
                                      className="h-7 px-2 text-[10px] font-mono text-white border-[#262626] hover:bg-white hover:text-black cursor-pointer mr-1"
                                    >
                                      Verify
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setViewingDossier(d)}
                                    className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                    title="Open Delegate Drawer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setEditingDelegate(d)}
                                    className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                    title="Edit Delegate"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setAllottingDelegate(d);
                                      setAllotForm({
                                        committee: d.allocatedCommittee || d.pref1_committee || "DISEC",
                                        country: d.allocatedCountry || (d.pref1_country || "").split("/")[0]?.trim() || "",
                                        sendEmail: false,
                                      });
                                    }}
                                    className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                    title="Allot Committee & Portfolio"
                                  >
                                    <Layers className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setCrmEmailTo(d.email);
                                      setCrmRecipientMode("SINGLE");
                                      setActiveTab("crm");
                                    }}
                                    className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                    title="Send Email"
                                  >
                                    <Mail className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteDelegate(d.regId, d.fullName, d.email, d.paymentScreenshotURL)}
                                    className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-950/20 cursor-pointer"
                                    title="Delete Delegate"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                              </React.Fragment>
                            );
                          });
                        })()
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ===============================================================
              TAB: DELEGATIONS (SCHOOL CONTINGENTS · MIN 15 · CUSTOM QUOTE)
              =============================================================== */}
          {activeTab === "delegations" && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      School Delegations ({delegations.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Minimum 15 delegates per delegation · Custom pricing quoted by Secretariat
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportCsv(delegations, "delegations")}
                    className="h-8 gap-1.5 text-xs border-[#262626] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-y border-[#1f1f1f] bg-black text-zinc-400 font-mono text-[10px] uppercase">
                        <th className="px-4 py-3">ID / Institution</th>
                        <th className="px-4 py-3">Adviser / Head</th>
                        <th className="px-4 py-3">Size (Min 15)</th>
                        <th className="px-4 py-3">Custom Quote / Fee</th>
                        <th className="px-4 py-3">Status / UTR</th>
                        <th className="px-3 py-3 text-right sticky right-0 z-10 bg-[#050505] border-l border-[#141414]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1f1f1f]">
                      {delegations.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-zinc-500 text-xs">
                            No institutional delegations registered yet.
                          </td>
                        </tr>
                      ) : (
                        delegations.map((d) => (
                          <tr key={d.delegationId} className="hover:bg-white/[0.02] transition-colors">
                            <td className="px-4 py-3">
                              <span className="font-semibold text-white block">
                                {d.instName}
                              </span>
                              <span className="font-mono text-[10px] text-zinc-500">
                                {d.delegationId}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-zinc-200 block">{d.adviserName || "Adviser"}</span>
                              <span className="text-zinc-500 font-mono text-[11px] block">{d.adviserEmail}</span>
                              {d.adviserPhone && (
                                <span className="text-zinc-500 font-mono text-[11px] block">+91 {d.adviserPhone}</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-white">
                              {d.delegateCount || 15} Delegates
                            </td>
                            <td className="px-4 py-3 font-mono text-white font-semibold">
                              {d.totalAmount || "Quote Requested"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="font-mono text-xs text-zinc-300 block">{d.paymentUTR || "QUOTE-REQUESTED"}</span>
                              <Badge
                                variant={d.paymentStatus === "VERIFIED" ? "success" : "secondary"}
                                className="text-[9px] py-0 uppercase font-mono mt-1"
                              >
                                {d.paymentStatus}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={async () => {
                                    const quote = window.prompt(
                                      `Set Custom Quoted Fee for ${d.instName} (${d.delegateCount || 15} Delegates):`,
                                      String(d.totalAmount || "₹30,000")
                                    );
                                    if (!quote || !quote.trim()) return;
                                    const cleanQuote = quote.trim();
                                    setDelegations((prev) =>
                                      prev.map((row) =>
                                        row.delegationId === d.delegationId
                                          ? { ...row, totalAmount: cleanQuote }
                                          : row
                                      )
                                    );
                                    notify(`Updated quote for ${d.instName} to ${cleanQuote}`);
                                    await fetch("/api/admin/", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        
                                        action: "ADMIN_UPDATE_DELEGATION_QUOTE",
                                        delegationId: d.delegationId,
                                        quotedFee: cleanQuote,
                                      }),
                                    }).catch(() => {});
                                  }}
                                  className="h-7 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                                >
                                  Set Quote
                                </Button>
                                {d.adviserPhone && (
                                  <a
                                    href={`https://wa.me/91${String(d.adviserPhone).replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                                      `Greetings from the Resolve MUN 2.0 Secretariat!\n\nWe have reviewed the institutional delegation roster for ${d.instName} (${d.delegateCount || 15} delegates, ID: ${d.delegationId}).\n\nOfficial Quoted Delegation Fee: ${d.totalAmount || "Custom Quote"}\nUPI ID: ${siteSettings.upiId || "9618768589@nyes"} (${siteSettings.upiPayee || "Nukala Sai Teja"})\n\nPlease share the UPI UTR once settled so we can activate all delegate passes.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center h-7 px-2.5 rounded-md border border-[#262626] bg-black text-zinc-200 hover:text-white text-[11px] font-mono"
                                  >
                                    WhatsApp Quote
                                  </a>
                                )}
                                {d.paymentScreenshotURL && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openScreenshotLightbox(d.paymentScreenshotURL, d)}
                                    className="h-7 text-xs border-[#262626] text-zinc-300 cursor-pointer"
                                  >
                                    <Eye className="h-3 w-3 mr-1" />
                                    Proof
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ===============================================================
              TAB: ABANDONED LEADS & REAL-TIME DRAFT TELEMETRY
              =============================================================== */}
          {activeTab === "leads" && (() => {
            const registeredEmailSet = new Set(
              (registrations || []).map((r) => String(r.email || "").trim().toLowerCase()).filter(Boolean)
            );
            const registeredPhoneSet = new Set(
              (registrations || []).map((r) => String(r.phone || "").replace(/\D/g, "").slice(-10)).filter((p) => p.length === 10)
            );
            const LEAD_STATUSES = ["New", "Contacted", "Follow-Up", "Converted", "Dead"];
            const statusCounts = { ALL: abandonedLeads.length };
            LEAD_STATUSES.forEach((st) => {
              statusCounts[st] = abandonedLeads.filter((l) => (l.leadStatus || "New") === st).length;
            });
            const q = leadSearch.trim().toLowerCase();
            const filteredLeads = abandonedLeads.filter((l) => {
              const st = l.leadStatus || "New";
              if (leadStatusFilter !== "ALL" && st !== leadStatusFilter) return false;
              if (!q) return true;
              return (
                String(l.fullName || l.name || "").toLowerCase().includes(q) ||
                String(l.email || "").toLowerCase().includes(q) ||
                String(l.phone || "").toLowerCase().includes(q) ||
                String(l.institution || "").toLowerCase().includes(q) ||
                String(l.adminNotes || "").toLowerCase().includes(q)
              );
            });
            const statusTone = (st) => {
              if (st === "Converted") return "border-emerald-500/35 bg-emerald-500/15 text-emerald-300";
              if (st === "Contacted") return "border-sky-500/35 bg-sky-500/15 text-sky-300";
              if (st === "Follow-Up") return "border-amber-500/35 bg-amber-500/15 text-amber-300";
              if (st === "Dead") return "border-zinc-600/40 bg-zinc-800/50 text-zinc-400";
              return "border-white/20 bg-white/[0.06] text-white";
            };

            return (
            <Card>
              <CardHeader className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-cyan-400" />
                      Abandoned Leads CRM &amp; Recovery Pipeline ({filteredLeads.length}/{abandonedLeads.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Live form drop-off telemetry with status tracking, persistent call/WhatsApp notes, exact timestamps, and one-click recovery.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearTestLeads}
                      className="h-8 gap-1.5 text-xs border-red-500/30 text-red-400 hover:bg-red-950/30 cursor-pointer"
                      title="Purge all test entries and blank leads"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Purge Test Leads
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCsv(filteredLeads, "abandoned_leads_crm")}
                      className="h-8 gap-1.5 text-xs border-white/15 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                  </div>
                </div>

                {/* CRM Filter Pills + Search */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {["ALL", ...LEAD_STATUSES].map((st) => {
                      const active = leadStatusFilter === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setLeadStatusFilter(st)}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-black border-white font-semibold"
                              : "bg-black/60 text-zinc-400 border-white/10 hover:text-white hover:border-white/25"
                          }`}
                        >
                          {st === "ALL" ? "All" : st} ({statusCounts[st] || 0})
                        </button>
                      );
                    })}
                  </div>
                  <div className="relative w-full lg:w-72">
                    <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Search name, email, phone, notes..."
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-white/15 bg-black/70 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-y border-white/10 bg-zinc-950 text-zinc-400 font-mono text-[10px] uppercase">
                        <th className="px-4 py-3">Candidate &amp; Form</th>
                        <th className="px-4 py-3">Contact &amp; School</th>
                        <th className="px-4 py-3">CRM Status &amp; Notes</th>
                        <th className="px-4 py-3">Progress &amp; Prefs</th>
                        <th className="px-4 py-3">Exact Timestamp (IST)</th>
                        <th className="px-4 py-3 text-right">Recovery Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredLeads.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-zinc-500 text-xs">
                            No leads matching this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredLeads.map((l, idx) => {
                          const leadKey = l.id || l.leadId || l.email || l.phone || `lead_${idx}`;
                          const currentStatus = l.leadStatus || "New";
                          const noteVal =
                            leadNotesDrafts[leadKey] !== undefined
                              ? leadNotesDrafts[leadKey]
                              : l.adminNotes || "";
                          const isNoteDirty = noteVal !== (l.adminNotes || "");
                          const cleanPhone10 = String(l.phone || "").replace(/\D/g, "").slice(-10);
                          const alreadyRegistered =
                            (l.email && registeredEmailSet.has(String(l.email).trim().toLowerCase())) ||
                            (cleanPhone10.length === 10 && registeredPhoneSet.has(cleanPhone10));

                          return (
                          <tr key={leadKey} className="hover:bg-white/[0.02] transition-colors align-top">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-white">
                                  {l.fullName || l.name || "Prospective Candidate"}
                                </span>
                                {alreadyRegistered && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[9px] font-mono font-bold uppercase text-emerald-300">
                                    Registered
                                  </span>
                                )}
                              </div>
                              <Badge variant="outline" className="text-[9px] font-mono mt-1 border-white/15 text-zinc-400">
                                {l.formType || "Individual Delegate"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5">
                              {l.email ? (
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`mailto:${l.email}`}
                                    className="font-mono text-zinc-200 hover:text-white hover:underline truncate max-w-[180px]"
                                  >
                                    {l.email}
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(l.email);
                                      notify("Copied email");
                                    }}
                                    className="text-zinc-500 hover:text-white cursor-pointer"
                                    title="Copy email"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-zinc-500 font-mono text-[11px] block italic">No email entered</span>
                              )}
                              {l.phone && (
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-mono text-zinc-400 text-[11px]">{l.phone}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(l.phone);
                                      notify("Copied phone");
                                    }}
                                    className="text-zinc-500 hover:text-white cursor-pointer"
                                    title="Copy phone"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                </div>
                              )}
                              <span className="text-[11px] text-zinc-500 block mt-1 truncate max-w-[190px]">
                                {l.institution || "Individual"}{l.grade ? ` · Grade ${l.grade}` : ""}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 min-w-[240px]">
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <select
                                  value={currentStatus}
                                  onChange={(e) => handleUpdateLead(l, { leadStatus: e.target.value })}
                                  className={`h-6 px-2 rounded-md border text-[10px] font-mono font-semibold focus:outline-none cursor-pointer ${statusTone(currentStatus)}`}
                                >
                                  {LEAD_STATUSES.map((st) => (
                                    <option key={st} value={st} className="bg-zinc-950 text-white">
                                      {st}
                                    </option>
                                  ))}
                                </select>
                                {l.lastContactedAt && (
                                  <span className="text-[10px] font-mono text-zinc-500 truncate" title={`Last contacted: ${formatDisplayDate(l.lastContactedAt)}`}>
                                    Contacted {formatDisplayDate(l.lastContactedAt)}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={noteVal}
                                  onChange={(e) =>
                                    setLeadNotesDrafts((prev) => ({ ...prev, [leadKey]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleUpdateLead(l, { adminNotes: noteVal });
                                    }
                                  }}
                                  placeholder="Add call / follow-up note..."
                                  className="flex-1 h-7 px-2 rounded-md border border-white/10 bg-black/70 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-white/35"
                                />
                                {isNoteDirty && (
                                  <button
                                    type="button"
                                    disabled={savingLeadId === leadKey}
                                    onClick={() => handleUpdateLead(l, { adminNotes: noteVal })}
                                    className="h-7 px-2 rounded-md bg-white text-black text-[10px] font-semibold hover:bg-zinc-200 cursor-pointer shrink-0"
                                  >
                                    {savingLeadId === leadKey ? "..." : "Save"}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge variant="outline" className="text-[10px] font-mono border-white/20 text-zinc-300">
                                {l.lastStep || l.step || "Step 1"}
                              </Badge>
                              <span className="text-zinc-400 font-mono text-[11px] block truncate max-w-[160px] mt-1">
                                {l.preferences || "Awaiting Selection"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-[11px] font-mono text-zinc-400 whitespace-nowrap tabular-nums">
                              {formatDisplayDate(l.timestamp)}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setViewingDraftLead(l)}
                                  className="h-7 px-2.5 text-xs border-white/15 gap-1 text-zinc-200 hover:text-white cursor-pointer"
                                  title="Inspect all fields filled by candidate"
                                >
                                  <Eye className="h-3.5 w-3.5 text-cyan-400" />
                                  <span>Inspect</span>
                                </Button>

                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setAddForm({
                                      fullName: l.fullName || l.name || "",
                                      email: l.email || "",
                                      phone: l.phone || "",
                                      institution: l.institution || "Individual",
                                      grade: l.grade || "11",
                                      dob: "",
                                      allocatedCommittee: (l.preferences || "DISEC").split(" · ")[0] || "DISEC",
                                      allocatedCountry: "",
                                      paymentStatus: "VERIFIED",
                                      paymentUTR: "PROMOTED-LEAD",
                                    });
                                    setIsAddModalOpen(true);
                                  }}
                                  className="h-7 px-2.5 text-xs border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-950/40 text-emerald-400 gap-1 cursor-pointer"
                                  title="Convert draft into official delegate"
                                >
                                  <UserPlus className="h-3.5 w-3.5" />
                                  <span>Allot</span>
                                </Button>

                                {l.phone && (
                                  <a
                                    href={`https://wa.me/91${l.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                                      `Hi ${l.fullName || l.name || "Delegate"}! We noticed you began your Resolve MUN 2.0 registration for ${l.preferences || "our committees"
                                      }. Would you like assistance securing your portfolio before seats fill up?`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => handleUpdateLead(l, { leadStatus: "Contacted", markContacted: true })}
                                    className="h-7 px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs flex items-center gap-1 font-mono transition-colors"
                                    title="Open WhatsApp chat & mark Contacted"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    <span>WA</span>
                                  </a>
                                )}

                                {l.email && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setCrmEmailTo(l.email);
                                      setCrmSubject("Complete Your Resolve MUN 2.0 Registration");
                                      setCrmMessageBody(`Dear ${l.fullName || l.name || "Delegate"},\n\nWe noticed you began your delegate registration for Resolve MUN 2.0 but didn't finish submitting your committee preferences.\n\nSlots across UNCSW, UNHRC, DISEC, Lok Sabha, and Marvel are moving quickly. You can resume your application directly at https://resolvemun.in/?open=delegate\n\nWarm regards,\nSecretariat, Resolve MUN 2.0`);
                                      setCrmRecipientMode("SINGLE");
                                      setActiveTab("crm");
                                    }}
                                    className="h-7 w-7 text-zinc-400 hover:text-white cursor-pointer"
                                    title="Send CRM Email"
                                  >
                                    <Mail className="h-3.5 w-3.5" />
                                  </Button>
                                )}

                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteLead(l.id || l.leadId, l.email, l.fullName || l.name)}
                                  className="h-7 w-7 text-zinc-500 hover:text-red-400 cursor-pointer"
                                  title="Delete Lead"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
            );
          })()}

          {/* ===============================================================
              TAB: LUMEN DELEGATES (SEPARATE POOL + ADMIN-ONLY DISEC (LUMEN))
              =============================================================== */}
          {activeTab === "lumen" && (() => {
            const q = deferredSearchQuery.toLowerCase().trim();
            const lumenList = registrations
              .filter((d) => isLumenDelegate(d))
              .filter((d) => {
                const matchSearch =
                  !q ||
                  (d.fullName || "").toLowerCase().includes(q) ||
                  (d.email || "").toLowerCase().includes(q) ||
                  (d.phone || "").toLowerCase().includes(q) ||
                  (d.regId || "").toLowerCase().includes(q) ||
                  (d.institution || "").toLowerCase().includes(q) ||
                  (d.allocatedCommittee || "").toLowerCase().includes(q) ||
                  (d.allocatedCountry || "").toLowerCase().includes(q);
                const matchComm =
                  committeeFilter === "ALL" ||
                  (d.allocatedCommittee || "").toUpperCase() === committeeFilter.toUpperCase();
                return matchSearch && matchComm;
              });
            const allottedLumen = lumenList.filter((d) => Boolean(d.allocatedCommittee)).length;
            const disecLumenCount = lumenList.filter(
              (d) => (d.allocatedCommittee || "").toUpperCase() === "DISEC (LUMEN)"
            ).length;
            const lumenPortalLink =
              typeof window !== "undefined" ? `${window.location.origin}/lumen` : "https://resolvemun.in/lumen";

            return (
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      Lumen Delegates ({lumenList.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      {allottedLumen} allotted · Committee allocation, dossier &amp; pass controls
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboardSafe(lumenPortalLink, "Lumen Portal Link")}
                      className="h-8 px-3 text-xs border-[#262626] bg-black text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Copy /lumen Link
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() =>
                        exportToCSV(
                          lumenList.map((d) => ({
                            RegID: d.regId,
                            Name: d.fullName,
                            Email: d.email,
                            Phone: d.phone,
                            School: d.institution,
                            Grade: d.grade,
                            DOB: d.dob,
                            ParentName: d.emergencyName || "",
                            ParentPhone: d.emergencyPhone || "",
                            Pref1: `${d.pref1_committee || ""} ${d.pref1_country || ""}`.trim(),
                            Pref2: `${d.pref2_committee || ""} ${d.pref2_country || ""}`.trim(),
                            Pref3: `${d.pref3_committee || ""} ${d.pref3_country || ""}`.trim(),
                            AllocatedCommittee: d.allocatedCommittee || "",
                            AllocatedPortfolio: d.allocatedCountry || "",
                            PaymentStatus: d.paymentStatus,
                          })),
                          "Resolve_MUN_Lumen_Delegates"
                        )
                      }
                      className="h-8 px-3 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                    >
                      Export CSV
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Search & Committee Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Lumen delegate by name, email, ID, school, portfolio..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#262626] bg-black text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                      />
                    </div>
                    <select
                      value={committeeFilter}
                      onChange={(e) => setCommitteeFilter(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-[#262626] bg-black text-xs text-zinc-200 font-mono focus:outline-none"
                    >
                      <option value="ALL">All Committees</option>
                      {COMMITTEES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Lumen Delegates Table (Identical Allocation & Action Flow) */}
                  <div className="rounded-lg border border-[#1a1a1a] bg-[#050505] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#181818] text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                            <th className="px-3 py-3">ID / Date</th>
                            <th className="px-3 py-3">Delegate &amp; School</th>
                            <th className="px-3 py-3">Preferences (1 · 2 · 3)</th>
                            <th className="px-3 py-3">Contact &amp; Parent</th>
                            <th className="px-3 py-3">Allocation</th>
                            <th className="px-3 py-3">Pass Status</th>
                            <th className="px-3 py-3 text-right sticky right-0 z-10 bg-[#050505] border-l border-[#141414]">Actions</th>
                          </tr>
                        </thead>
                        <tbody
                      key={`${committeeFilter}|${prefCommitteeFilter}|${prefRankFilter}|${paymentFilter}|${delegateSortBy}`}
                      className="divide-y divide-[#141414] font-sans"
                    >
                          {lumenList.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-10 text-center text-zinc-500 text-xs">
                                No Lumen delegates found.
                              </td>
                            </tr>
                          ) : (
                            lumenList.map((d) => (
                              <tr
                                key={d.regId}
                                onClick={() => setViewingDossier(d)}
                                className="admin-fast-row hover:bg-white/[0.025] transition-colors cursor-pointer group"
                              >
                                <td className="px-3 py-3.5 whitespace-nowrap align-top">
                                  <span className="font-mono text-xs font-semibold text-white block">{d.regId}</span>
                                  <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">{formatDisplayDate(d.timestamp)}</span>
                                  <span className="text-[10px] font-mono text-sky-400 block mt-0.5">Lumen Transfer</span>
                                </td>
                                <td className="px-3 py-3.5 align-top">
                                  <span className="font-semibold text-white group-hover:underline block">{d.fullName}</span>
                                  <span className="text-[11px] text-zinc-400 block truncate max-w-[190px] mt-0.5">
                                    {d.institution || "Independent"} · Grade {d.grade || "—"}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                                    DOB: {d.dob || "—"} · No Bus (Lumen)
                                  </span>
                                </td>
                                <td className="px-3 py-3.5 align-top">
                                  <div className="space-y-0.5 text-[11px] font-mono leading-snug">
                                    {[1, 2, 3].map((n) => {
                                      const cm = d[`pref${n}_committee`];
                                      const ct = d[`pref${n}_country`];
                                      if (!cm) return null;
                                      return (
                                        <div key={n} className="truncate max-w-[180px] text-zinc-300" title={`Choice ${n}: ${cm}${ct ? " — " + ct : ""}`}>
                                          <span className="text-zinc-600">{n}.</span>{" "}
                                          <span className="text-zinc-100 font-medium">{cm}</span>
                                          {ct ? <span className="text-zinc-500"> · {ct}</span> : ""}
                                        </div>
                                      );
                                    })}
                                    {!d.pref1_committee && !d.pref2_committee && !d.pref3_committee && (
                                      <span className="text-zinc-600">—</span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <span className="text-zinc-200 block font-mono text-[11px] truncate max-w-[165px]" title={d.email}>{d.email}</span>
                                  <a
                                    href={`https://wa.me/91${String(d.phone || "").replace(/[^0-9]/g, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-zinc-400 hover:text-white transition-colors text-[11px] font-mono block mt-0.5"
                                  >
                                    +91 {d.phone || "—"}
                                  </a>
                                  {(d.emergencyName || d.emergencyPhone) ? (
                                    <span className="text-[10px] font-mono text-zinc-500 block mt-0.5 truncate max-w-[165px]">
                                      Parent: {d.emergencyName || "—"}{d.emergencyPhone ? ` · ${d.emergencyPhone}` : ""}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-[10px] font-mono text-red-400">
                                      <AlertCircle className="h-3 w-3 shrink-0" />
                                      Missing Parent Info
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 align-top" onClick={(e) => e.stopPropagation()}>
                                  {d.allocatedCommittee ? (
                                    <div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono text-xs font-bold text-white">{d.allocatedCommittee}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleClearAllocation(d.regId || d.id, d.fullName || d.name, d.email, d.id)}
                                          title="Clear Allocation"
                                          className="text-zinc-600 hover:text-red-400 p-0.5 rounded cursor-pointer transition-colors"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <span className="block text-[11px] text-zinc-400 truncate max-w-[160px] mt-0.5">
                                        {d.allocatedCountry || "General Delegate"}
                                      </span>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAllottingDelegate(d);
                                        setAllotForm({
                                          committee: d.pref1_committee || "DISEC",
                                          country: (d.pref1_country || "").split("/")[0]?.trim() || "",
                                          sendEmail: false,
                                        });
                                      }}
                                      className="text-[11px] font-mono text-sky-400 hover:text-white underline decoration-sky-700 underline-offset-2 cursor-pointer"
                                    >
                                      + Assign
                                    </button>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <span className="font-mono text-xs font-semibold text-white block">Lumen Pass</span>
                                  <div className="flex items-center gap-2 mt-1 text-[11px] font-mono">
                                    {d.paymentStatus === "VERIFIED" ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                        Verified
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-amber-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                        Pending
                                      </span>
                                    )}
                                    {d.paymentScreenshotURL && (
                                      <button
                                        onClick={() => openScreenshotLightbox(d.paymentScreenshotURL, d)}
                                        className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                                      >
                                        Proof
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 text-right whitespace-nowrap align-top sticky right-0 z-10 bg-[#050505] group-hover:bg-[#0c0c0c] border-l border-[#141414]" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-end gap-1">
                                    {d.paymentStatus !== "VERIFIED" && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleVerifyPayment(d.regId, d.email, "VERIFIED")}
                                        className="h-7 px-2 text-[10px] font-mono text-white border-[#262626] hover:bg-white hover:text-black cursor-pointer mr-1"
                                      >
                                        Verify
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => setViewingDossier(d)}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Open Delegate Drawer"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => setEditingDelegate(d)}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Edit Delegate"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => {
                                        setAllottingDelegate(d);
                                        setAllotForm({
                                          committee: d.allocatedCommittee || d.pref1_committee || "DISEC",
                                          country: d.allocatedCountry || (d.pref1_country || "").split("/")[0]?.trim() || "",
                                          sendEmail: false,
                                        });
                                      }}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Allot Committee & Portfolio"
                                    >
                                      <Layers className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleDeleteDelegate(d.regId, d.fullName, d.email)}
                                      className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                      title="Delete Delegate"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* ===============================================================
              TAB: NORTHFIELD HOST SCHOOL DELEGATES (₹1,800 · NO BUS)
              =============================================================== */}
          {activeTab === "northfield" && (() => {
            const q = deferredSearchQuery.toLowerCase().trim();
            const nfList = registrations
              .filter((d) => isNorthfieldDelegate(d))
              .filter((d) => {
                const matchSearch =
                  !q ||
                  (d.fullName || "").toLowerCase().includes(q) ||
                  (d.email || "").toLowerCase().includes(q) ||
                  (d.phone || "").toLowerCase().includes(q) ||
                  (d.regId || "").toLowerCase().includes(q) ||
                  (d.grade || "").toLowerCase().includes(q) ||
                  (d.allocatedCommittee || "").toLowerCase().includes(q) ||
                  (d.allocatedCountry || "").toLowerCase().includes(q);
                const matchComm =
                  committeeFilter === "ALL" ||
                  (d.allocatedCommittee || "").toUpperCase() === committeeFilter.toUpperCase();
                return matchSearch && matchComm;
              });
            const verifiedNf = nfList.filter((d) => d.paymentStatus === "VERIFIED").length;
            const allottedNf = nfList.filter((d) => Boolean(d.allocatedCommittee)).length;
            const nfPortalLink =
              typeof window !== "undefined" ? `${window.location.origin}/northfield` : "https://resolvemun.in/northfield";

            return (
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      Northfield Delegates ({nfList.length})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Host School · ₹1,800 flat · No bus transport · {verifiedNf} verified · {allottedNf} allotted
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboardSafe(nfPortalLink, "Northfield Registration Link")}
                      className="h-8 px-3 text-xs border-[#262626] bg-black text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Copy /northfield Link
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() =>
                        exportToCSV(
                          nfList.map((d) => ({
                            RegID: d.regId,
                            Name: d.fullName,
                            Email: d.email,
                            Phone: d.phone,
                            Grade: d.grade,
                            DOB: d.dob,
                            ParentName: d.emergencyName || "",
                            ParentPhone: d.emergencyPhone || "",
                            Pref1: `${d.pref1_committee || ""} ${d.pref1_country || ""}`.trim(),
                            Pref2: `${d.pref2_committee || ""} ${d.pref2_country || ""}`.trim(),
                            Pref3: `${d.pref3_committee || ""} ${d.pref3_country || ""}`.trim(),
                            AllocatedCommittee: d.allocatedCommittee || "",
                            AllocatedPortfolio: d.allocatedCountry || "",
                            Fee: d.registrationFee || 1800,
                            UTR: d.paymentUTR || "",
                            PaymentStatus: d.paymentStatus,
                          })),
                          "Resolve_MUN_Northfield_Delegates"
                        )
                      }
                      className="h-8 px-3 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                    >
                      Export CSV
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Northfield student by name, grade, email, ID, portfolio..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#262626] bg-black text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                      />
                    </div>
                    <select
                      value={committeeFilter}
                      onChange={(e) => setCommitteeFilter(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-[#262626] bg-black text-xs text-zinc-200 font-mono focus:outline-none"
                    >
                      <option value="ALL">All Committees</option>
                      {COMMITTEES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-lg border border-[#1a1a1a] bg-[#050505] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#181818] text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                            <th className="px-3 py-3">ID / Date</th>
                            <th className="px-3 py-3">Student &amp; Grade</th>
                            <th className="px-3 py-3">Preferences (1 · 2 · 3)</th>
                            <th className="px-3 py-3">Contact &amp; Parent</th>
                            <th className="px-3 py-3">Allocation</th>
                            <th className="px-3 py-3">Payment (₹1,800)</th>
                            <th className="px-3 py-3 text-right sticky right-0 z-10 bg-[#050505] border-l border-[#141414]">Actions</th>
                          </tr>
                        </thead>
                        <tbody
                          key={`nf|${committeeFilter}|${searchQuery}`}
                          className="divide-y divide-[#141414] font-sans"
                        >
                          {nfList.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-10 text-center text-zinc-500 text-xs">
                                No Northfield delegates yet. Share <span className="font-mono text-zinc-300">resolvemun.in/northfield</span> to collect registrations.
                              </td>
                            </tr>
                          ) : (
                            nfList.map((d) => (
                              <tr
                                key={d.id || d.regId}
                                onClick={() => setViewingDossier(d)}
                                className="admin-fast-row hover:bg-white/[0.025] transition-colors cursor-pointer group"
                              >
                                <td className="px-3 py-3.5 whitespace-nowrap align-top">
                                  <span className="font-mono text-xs font-semibold text-white block">{d.regId}</span>
                                  <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">{formatDisplayDate(d.timestamp)}</span>
                                  <span className="text-[10px] font-mono text-emerald-400 block mt-0.5">Host School</span>
                                </td>
                                <td className="px-3 py-3.5 align-top">
                                  <span className="font-semibold text-white group-hover:underline block">{d.fullName}</span>
                                  <span className="text-[11px] text-zinc-400 block mt-0.5">
                                    Grade {d.grade || "—"} · DOB: {d.dob || "—"}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                                    No Bus (Northfield)
                                  </span>
                                </td>
                                <td className="px-3 py-3.5 align-top">
                                  <div className="space-y-0.5 text-[11px] font-mono leading-snug">
                                    {[1, 2, 3].map((n) => {
                                      const cm = d[`pref${n}_committee`];
                                      const ct = d[`pref${n}_country`];
                                      if (!cm) return null;
                                      return (
                                        <div key={n} className="truncate max-w-[180px] text-zinc-300" title={`Choice ${n}: ${cm}${ct ? " — " + ct : ""}`}>
                                          <span className="text-zinc-600">{n}.</span>{" "}
                                          <span className="text-zinc-100 font-medium">{cm}</span>
                                          {ct ? <span className="text-zinc-500"> · {ct}</span> : ""}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <span className="text-zinc-200 block font-mono text-[11px] truncate max-w-[165px]" title={d.email}>{d.email}</span>
                                  <a
                                    href={`https://wa.me/91${String(d.phone || "").replace(/[^0-9]/g, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-zinc-400 hover:text-white transition-colors text-[11px] font-mono block mt-0.5"
                                  >
                                    +91 {d.phone || "—"}
                                  </a>
                                  {(d.emergencyName || d.emergencyPhone) && (
                                    <span className="text-[10px] font-mono text-zinc-500 block mt-0.5 truncate max-w-[165px]">
                                      Parent: {d.emergencyName || "—"}{d.emergencyPhone ? ` · ${d.emergencyPhone}` : ""}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 align-top" onClick={(e) => e.stopPropagation()}>
                                  {d.allocatedCommittee ? (
                                    <div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono text-xs font-bold text-white">{d.allocatedCommittee}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleClearAllocation(d.regId || d.id, d.fullName || d.name, d.email, d.id)}
                                          title="Clear Allocation"
                                          className="text-zinc-600 hover:text-red-400 p-0.5 rounded cursor-pointer transition-colors"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <span className="block text-[11px] text-zinc-400 truncate max-w-[160px] mt-0.5">
                                        {d.allocatedCountry || "General Delegate"}
                                      </span>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAllottingDelegate(d);
                                        setAllotForm({
                                          committee: d.pref1_committee || "DISEC",
                                          country: (d.pref1_country || "").split("/")[0]?.trim() || "",
                                          sendEmail: false,
                                        });
                                      }}
                                      className="text-[11px] font-mono text-emerald-400 hover:text-white underline decoration-emerald-700 underline-offset-2 cursor-pointer"
                                    >
                                      + Assign
                                    </button>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <span className="font-mono text-xs font-semibold text-white block">₹{Number(d.registrationFee || 1800).toLocaleString("en-IN")}</span>
                                  <span className="text-[10px] font-mono text-zinc-500 block truncate max-w-[120px]">{d.paymentUTR || "—"}</span>
                                  <div className="flex items-center gap-2 mt-1 text-[11px] font-mono">
                                    {d.paymentStatus === "VERIFIED" ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                        Verified
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-amber-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                        Pending
                                      </span>
                                    )}
                                    {d.paymentScreenshotURL && (
                                      <button
                                        onClick={() => openScreenshotLightbox(d.paymentScreenshotURL, d)}
                                        className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                                      >
                                        Proof
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 text-right whitespace-nowrap align-top sticky right-0 z-10 bg-[#050505] group-hover:bg-[#0c0c0c] border-l border-[#141414]" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-end gap-1">
                                    {d.paymentStatus !== "VERIFIED" && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleVerifyPayment(d.regId, d.email, "VERIFIED")}
                                        className="h-7 px-2 text-[10px] font-mono text-white border-[#262626] hover:bg-white hover:text-black cursor-pointer mr-1"
                                      >
                                        Verify
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => setViewingDossier(d)}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Open Delegate Drawer"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => setEditingDelegate(d)}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Edit Delegate"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => {
                                        setAllottingDelegate(d);
                                        setAllotForm({
                                          committee: d.allocatedCommittee || d.pref1_committee || "DISEC",
                                          country: d.allocatedCountry || (d.pref1_country || "").split("/")[0]?.trim() || "",
                                          sendEmail: false,
                                        });
                                      }}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                      title="Allot Committee & Portfolio"
                                    >
                                      <Layers className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleDeleteDelegate(d.regId, d.fullName, d.email)}
                                      className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                      title="Delete Delegate"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* ===============================================================
              TAB: SOCIALS NIGHT PASSES (₹499 & GROUP 30+ TRANSPORT)
              =============================================================== */}
          {activeTab === "socials" && (() => {
            const socialsLink =
              typeof window !== "undefined" ? `${window.location.origin}/register/socials` : "https://resolvemun.in/register/socials";
            const verifiedSocials = socialsPasses.filter((s) => s.paymentStatus === "VERIFIED").length;
            const groupTransportCount = socialsPasses.filter((s) => String(s.transport || "").toLowerCase().includes("30+") || String(s.transport || "").toLowerCase().includes("group")).length;
            const iridaCount = socialsPasses.filter((s) => String(s.referral || "").trim().toUpperCase() === "IRIDAINVITE").length;
            const iridaLink = `${socialsLink}?ref=IRIDAINVITE`;

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-lg font-semibold tracking-tight text-white">
                      Socials Night Passes ({socialsPasses.length})
                    </h2>
                    <p className="m-0 text-xs text-zinc-500 mt-0.5">
                      ₹{Number(siteSettings.socialsFee || 499).toLocaleString("en-IN")} per pass · {verifiedSocials} verified · {groupTransportCount} group 30+ transport · <span className="text-emerald-400 font-mono">IRIDAINVITE: {iridaCount}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboardSafe(iridaLink, "IRIDAINVITE Socials Link")}
                      className="h-8 px-3 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-xs font-mono text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      Copy IRIDAINVITE Link
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboardSafe(socialsLink, "Socials Pass Link")}
                      className="h-8 px-3 rounded-md border border-[#242428] bg-[#0a0a0c] text-xs text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Copy /register/socials
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportToCSV(
                          socialsPasses.map((s) => ({
                            PassID: s.regId,
                            Name: s.fullName,
                            Email: s.email,
                            Phone: s.phone,
                            School: s.institution,
                            Grade: s.grade,
                            DOB: s.dob,
                            ParentName: s.emergencyName || "",
                            ParentPhone: s.emergencyPhone || "",
                            Transport: s.transport,
                            Fee: s.registrationFee || 499,
                            Referral: s.referral || "",
                            UTR: s.paymentUTR,
                            Status: s.paymentStatus,
                            Proof: s.paymentScreenshotURL,
                          })),
                          "Resolve_MUN_Socials_Passes"
                        )
                      }
                      className="h-8 px-3 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-medium cursor-pointer"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                {socialsPasses.some((s) => !s.emergencyName && !s.emergencyPhone) && (
                  <div className="px-4 py-3 rounded-lg border border-red-500/35 bg-red-500/10 text-xs text-red-300 flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>
                      <strong>
                        {socialsPasses.filter((s) => !s.emergencyName && !s.emergencyPhone).length}
                      </strong>{" "}
                      Socials Pass attendee(s) have not submitted Parent / Guardian details yet. Click any row to open the full view panel.
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-[#1c1c20] bg-[#050507] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#18181c] text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                          <th className="py-3 px-4">Pass ID / Date</th>
                          <th className="py-3 px-4">Attendee &amp; School</th>
                          <th className="py-3 px-4">Contact &amp; Parent</th>
                          <th className="py-3 px-4">Transport / Group</th>
                          <th className="py-3 px-4">Payment &amp; Proof</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141418] text-xs">
                        {socialsPasses.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-zinc-500">
                              No Socials Pass registrations yet. Share {socialsLink} to start selling ₹499 passes!
                            </td>
                          </tr>
                        ) : (
                          socialsPasses.map((s) => {
                            const isGroup30 = String(s.transport || "").toLowerCase().includes("30+") || String(s.transport || "").toLowerCase().includes("group");
                            const missingParent = !s.emergencyName && !s.emergencyPhone;
                            return (
                              <tr
                                key={s.regId}
                                onClick={() => setViewingDossier({ ...s, allocatedCommittee: "Socials Night Pass", allocatedCountry: s.transport || "Self Commute" })}
                                className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                              >
                                <td className="py-3.5 px-4 whitespace-nowrap align-top">
                                  <div className="font-mono font-semibold text-white">{s.regId}</div>
                                  <div className="text-[10px] font-mono text-zinc-500 mt-0.5">{formatDisplayDate(s.timestamp)}</div>
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-semibold text-white">{s.fullName}</div>
                                  <div className="text-[11px] text-zinc-400 mt-0.5">
                                    {s.institution || "Individual"}{s.grade ? ` · ${s.grade}` : ""}
                                  </div>
                                  {s.dob && <div className="text-[10px] font-mono text-zinc-500 mt-0.5">DOB: {s.dob}</div>}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <div className="font-mono text-[11px] text-zinc-200">{s.email}</div>
                                  <a
                                    href={`https://wa.me/91${String(s.phone || "").replace(/[^0-9]/g, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono text-[11px] text-zinc-400 hover:text-white block mt-0.5"
                                  >
                                    +91 {s.phone || "—"}
                                  </a>
                                  {missingParent ? (
                                    <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-[10px] font-mono text-red-400">
                                      <AlertCircle className="h-3 w-3 shrink-0" />
                                      Missing Parent Info
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono text-zinc-400 block mt-0.5">
                                      Parent: {s.emergencyName || "—"}{s.emergencyPhone ? ` · ${s.emergencyPhone}` : ""}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  {isGroup30 ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                                      30+ Group Transport
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-mono text-zinc-400">{s.transport || "Self Commute"}</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-mono font-semibold text-white">₹{Number(s.registrationFee || 499).toLocaleString("en-IN")}</span>
                                    {s.referral && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 font-mono text-[10px] font-semibold text-emerald-300">
                                        {String(s.referral).toUpperCase()}
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono text-[11px] text-zinc-400 mt-0.5">{s.paymentUTR || "PENDING"}</div>
                                  <div className="flex items-center gap-2.5 mt-1 text-[11px] font-mono">
                                    {s.paymentStatus === "VERIFIED" ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                        Verified
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-amber-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                        Pending
                                      </span>
                                    )}
                                    {s.paymentScreenshotURL && (
                                      <button
                                        type="button"
                                        onClick={() => openScreenshotLightbox(s.paymentScreenshotURL, s)}
                                        className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                                      >
                                        Proof
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap align-top" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => setViewingDossier({ ...s, allocatedCommittee: "Socials Night Pass", allocatedCountry: s.transport || "Self Commute" })}
                                      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                                      title="Open Full View Panel"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                    {s.paymentStatus !== "VERIFIED" ? (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                          await handleVerifyPayment(s.regId, s.email, "VERIFIED");
                                          setSocialsPasses((prev) => prev.map((x) => (x.regId === s.regId ? { ...x, paymentStatus: "VERIFIED" } : x)));
                                        }}
                                        className="h-7 px-2.5 text-[10px] font-mono text-white border-[#262626] hover:bg-white hover:text-black cursor-pointer"
                                      >
                                        Verify
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                          await handleVerifyPayment(s.regId, s.email, "PENDING_VERIFICATION");
                                          setSocialsPasses((prev) => prev.map((x) => (x.regId === s.regId ? { ...x, paymentStatus: "PENDING_VERIFICATION" } : x)));
                                        }}
                                        className="h-7 px-2.5 text-[10px] font-mono text-amber-300 border-amber-500/35 hover:bg-amber-500/15 cursor-pointer"
                                        title="Revert back to Pending Verification"
                                      >
                                        Unverify
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={async () => {
                                        await handleDeleteDelegate(s.regId, s.fullName, s.email);
                                        setSocialsPasses((prev) => prev.filter((x) => x.regId !== s.regId));
                                      }}
                                      className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                      title="Delete Socials Pass"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ===============================================================
              TAB: DEDICATED OC ROSTER (PLANS, PAYMENT PROOFS, REFERRALS)
              =============================================================== */}
          {activeTab === "oc" && (() => {
            const officialCodes = Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : [];
            const ocPortalLink =
              typeof window !== "undefined" ? `${window.location.origin}/oc` : "https://resolvemun.in/oc";

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-lg font-semibold tracking-tight text-white">
                      Organizing Committee ({ocApplications.length})
                    </h2>
                    <p className="m-0 text-xs text-zinc-500 mt-0.5">
                      Check OC plans, payment proofs, UTRs, departments, and referral earnings.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboardSafe(ocPortalLink, "OC Portal Link")}
                      className="h-8 px-3 rounded-md border border-[#242428] bg-[#0a0a0c] text-xs text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Copy /oc Link
                    </button>
                    <button
                      type="button"
                      onClick={() => exportCsv(ocApplications, "oc_roster")}
                      className="h-8 px-3 rounded-md bg-white text-black text-xs font-semibold hover:bg-zinc-200 cursor-pointer"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-[#1c1c20] bg-black overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#18181b] text-[11px] text-zinc-500 font-medium">
                          <th className="py-3 px-4 font-medium">OC Member</th>
                          <th className="py-3 px-4 font-medium">Department &amp; School</th>
                          <th className="py-3 px-4 font-medium">Payment Plan &amp; UTR</th>
                          <th className="py-3 px-4 font-medium">Payment Proof</th>
                          <th className="py-3 px-4 font-medium">Referral Code &amp; Cash</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141418]">
                        {ocApplications.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-zinc-500">
                              No OC members registered yet.
                            </td>
                          </tr>
                        ) : (
                          ocApplications.map((o, idx) => {
                            const em = String(o.email || "").trim().toLowerCase();
                            const proofUrl = o.paymentScreenshotUrl || o.payment_screenshot_url || o.cvUrl || "";
                            const feePlan = o.feeTier || o.paymentTier || o.payment_tier || "Not Specified";
                            const utr = o.paymentUtr || o.payment_utr || "—";
                            const isApproved = o.status === "Approved" || o.status === "Accepted";
                            const isRejected = o.status === "Rejected" || o.status === "Declined";
                            const ocCodes = officialCodes.filter(
                              (c) => String(c.ownerEmail || "").trim().toLowerCase() === em && c.active !== false
                            );
                            const codeSet = new Set(ocCodes.map((c) => String(c.code || "").toUpperCase()));
                            const referredDels = (registrations || []).filter((r) =>
                              codeSet.has(String(r.referral || r.referralCode || "").toUpperCase())
                            );
                            const verifiedDels = referredDels.filter((r) => r.paymentStatus === "VERIFIED");
                            const cashEarned = verifiedDels.reduce((sum, r) => {
                              const cObj = ocCodes.find(
                                (c) => String(c.code || "").toUpperCase() === String(r.referral || r.referralCode || "").toUpperCase()
                              );
                              const ts = new Date(r?.createdAt || r?.timestamp || 0).getTime();
                              const isPriority = Number.isFinite(ts) && ts > 0 && ts < new Date("2026-12-14T00:00:00+05:30").getTime();
                              if (isPriority) {
                                const paid = Number(r?.registrationFee || 0);
                                const disc = paid > 0 ? Math.max(0, Math.min(400, 2500 - paid)) : Math.max(0, Math.min(400, Number(cObj?.discountAmount || 0)));
                                return sum + Math.max(0, 400 - disc);
                              }
                              return sum + Math.max(0, 300 - Math.max(0, Math.min(300, Number(cObj?.discountAmount || 0))));
                            }, 0);

                            return (
                              <tr
                                key={o.id || o.appId || idx}
                                onClick={() => setSelectedTeamApp({ ...o, roleType: "OC", proofUrl, feePlan, utr, ocCodes, referredDels, verifiedDels, cashEarned })}
                                className="hover:bg-[#08080b] transition-colors cursor-pointer"
                              >
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-medium text-white">{o.fullName || o.name || "OC Member"}</div>
                                  <div className="text-[11px] text-zinc-400">{o.email}</div>
                                  <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                                    {o.phone || "—"} {o.appId ? `· ${o.appId}` : ""}
                                  </div>
                                  <div className="text-[10px] font-mono text-zinc-500 mt-1 tabular-nums">
                                    {formatDisplayDate(o.timestamp || o.createdAt || o.created_at)}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="text-white font-medium">
                                    {o.allocatedDepartment || o.department || o.department1 || "Organizing Committee"}
                                  </div>
                                  <div className="text-[11px] text-zinc-400 mt-0.5">
                                    {o.school || o.institute || "—"} {o.grade ? `· ${o.grade}` : ""}
                                  </div>
                                  <div className="text-[11px] text-zinc-500 mt-0.5">
                                    Transport:{" "}
                                    {(() => {
                                      const tl = String(feePlan || "").toLowerCase();
                                      const eligible =
                                        !tl.includes("later") &&
                                        !tl.includes("excluded") &&
                                        !tl.includes("no transport") &&
                                        !tl.includes("basic") &&
                                        (tl.includes("1,500") || tl.includes("1500"));
                                      return eligible ? (o.transportNeeded || o.transport || "Yes") : "No";
                                    })()}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="text-white font-medium">{feePlan}</div>
                                  <div className="text-[11px] font-mono text-zinc-500 mt-0.5">UTR: {utr}</div>
                                </td>
                                <td className="py-3.5 px-4 align-top whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                  {proofUrl ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openScreenshotLightbox(proofUrl, {
                                          fullName: o.fullName || o.name || "OC Member",
                                          email: o.email || "",
                                          regId: o.appId || o.id || "OC",
                                          paymentUTR: utr,
                                          paymentScreenshotURL: proofUrl,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-[#242428] bg-[#0a0a0c] text-[11px] text-zinc-200 hover:text-white hover:border-zinc-500 cursor-pointer"
                                      title="View Payment Proof"
                                    >
                                      <Eye className="h-3 w-3" />
                                      <span>View Proof</span>
                                    </button>
                                  ) : (
                                    <span className="text-[11px] text-zinc-600">No screenshot</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  {ocCodes.length > 0 ? (
                                    <div>
                                      <div className="font-mono font-semibold text-white">
                                        {ocCodes.map((c) => c.code).join(", ")}
                                      </div>
                                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                                        {verifiedDels.length}/{referredDels.length} verified ·{" "}
                                        <strong className="text-emerald-400">₹{cashEarned.toLocaleString("en-IN")}</strong>
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-zinc-600">No code yet</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1.5 text-[11px] font-medium",
                                      isApproved ? "text-emerald-400" : isRejected ? "text-red-400" : "text-amber-400"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 rounded-full",
                                        isApproved ? "bg-emerald-400" : isRejected ? "bg-red-400" : "bg-amber-400"
                                      )}
                                    />
                                    {o.status || "Pending Approval"}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 align-top text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedTeamApp({ ...o, roleType: "OC", proofUrl, feePlan, utr, ocCodes, referredDels, verifiedDels, cashEarned })}
                                      className="h-7 px-2.5 rounded-md border border-[#26262a] bg-[#0a0a0c] text-zinc-200 hover:text-white hover:border-zinc-500 text-[11px] font-medium cursor-pointer"
                                    >
                                      Inspect
                                    </button>
                                    {!isApproved && (
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateApplicantStatus({ ...o, roleType: "OC" }, "Approved")}
                                        className="h-7 px-2.5 rounded-md bg-white text-black text-[11px] font-semibold hover:bg-zinc-200 cursor-pointer"
                                      >
                                        Approve
                                      </button>
                                    )}
                                    {!isRejected && (
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateApplicantStatus({ ...o, roleType: "OC" }, "Rejected")}
                                        className="h-7 px-2.5 rounded-md border border-[#26262a] bg-black text-zinc-300 hover:text-red-400 hover:border-red-500/40 text-[11px] font-medium cursor-pointer"
                                      >
                                        Reject
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteApplicant({ ...o, roleType: "OC" })}
                                      className="h-7 w-7 rounded-md border border-[#26262a] bg-black text-zinc-500 hover:text-red-400 hover:border-red-500/40 inline-flex items-center justify-center cursor-pointer"
                                      title="Delete OC record"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ===============================================================
              TAB: EB & SECRETARIAT APPLICATIONS (CLOSED)
              =============================================================== */}
          {activeTab === "applications" && (
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      EB &amp; Secretariat Applications (Closed)
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      New Executive Board and Secretariat applications are closed. Existing submissions can still be reviewed below (OC members are in the OC Team tab).
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {["ALL", "SEC", "EB"].map((t) => (
                      <Button
                        key={t}
                        variant={appTypeFilter === t ? "default" : "outline"}
                        size="sm"
                        onClick={() => setAppTypeFilter(t)}
                        className="h-7 text-[11px] font-mono"
                      >
                        {t}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-y border-white/10 bg-zinc-950 text-zinc-400 font-mono text-[10px] uppercase">
                        <th className="px-4 py-3">Applicant &amp; Role</th>
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Department / Motivation</th>
                        <th className="px-4 py-3">CV / Resume</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {[
                        ...secApplications.map((a) => ({ ...a, roleType: "SEC" })),
                        ...ebApplications.map((a) => ({ ...a, roleType: "EB" })),
                      ]
                        .filter((a) => appTypeFilter === "ALL" || a.roleType === appTypeFilter)
                        .map((a, idx) => (
                          <tr
                            key={idx}
                            onClick={() => setSelectedTeamApp(a)}
                            className="hover:bg-zinc-900/60 cursor-pointer transition-colors"
                          >
                            <td className="px-4 py-3">
                              <span className="font-semibold text-white block">
                                {a.fullName || a.name || "Candidate"}
                              </span>
                              <Badge variant="outline" className="text-[9px] font-mono mt-0.5">
                                {a.roleType === "OC" ? "Organizing Committee" : a.roleType === "SEC" ? "Secretariat" : "Executive Board"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-mono text-zinc-300 block">{a.email}</span>
                              <span className="font-mono text-zinc-500 text-[11px] block">{a.phone}</span>
                            </td>
                            <td className="px-4 py-3 max-w-sm">
                              <p className="line-clamp-2 text-zinc-400 text-[11px]">
                                {a.whyJoin || a.previousExperience || a.munExperience || a.sop || a.department || "No statement provided"}
                              </p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {a.cvUrl || a.resumeUrl || a.portfolioUrl ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openScreenshotLightbox(a.cvUrl || a.resumeUrl || a.portfolioUrl, a);
                                  }}
                                  className="h-7 text-[10px] border-cyan-500/30 text-cyan-300 hover:bg-cyan-950/40 cursor-pointer"
                                >
                                  <FileText className="h-3 w-3 mr-1" />
                                  View CV
                                </Button>
                              ) : (
                                <span className="text-[10px] text-zinc-600 italic font-mono">No CV</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={a.status === "Accepted" ? "default" : "secondary"}
                                className={cn(
                                  "text-[10px] font-mono",
                                  a.status === "Accepted" && "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                )}
                              >
                                {a.status || "Under Review"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                                <Button
                                  size="sm"
                                  onClick={() => setSelectedTeamApp(a)}
                                  className="h-7 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  Inspect
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setCrmEmailTo(a.email);
                                    setCrmSubject(`Resolve MUN 2.0 — ${a.roleType} Application Status`);
                                    setCrmMessageBody(`Dear ${a.fullName || "Candidate"},\n\nThank you for applying for the Resolve MUN 2.0 ${a.roleType === "OC" ? "Organizing Committee" : a.roleType === "EB" ? "Executive Board" : "Secretariat"}.\n\nWe have reviewed your profile and would like to invite you for a virtual interview with the team.\n\nPlease reply to this email with your availability.\n\nWarm regards,\nResolve MUN 2.0 Secretariat`);
                                    setCrmRecipientMode("SINGLE");
                                    setActiveTab("crm");
                                  }}
                                  className="h-7 text-xs border-white/10 hover:bg-white/10 text-zinc-300 cursor-pointer"
                                  title="Message in CRM"
                                >
                                  <Mail className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteApplicant(a)}
                                  className="h-7 text-xs border-red-500/30 text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                                  title="Delete Application"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ===============================================================
              TAB: SECRETARIAT & OC ROSTER + 3 DEDICATED ONBOARDING LINKS
              =============================================================== */}
          {activeTab === "secretariat" && (() => {
            const origin = typeof window !== "undefined" ? window.location.origin : "https://resolvemun.in";
            const onboardingLink = `${origin}/secretariat`;
            const ocOnboardingLink = `${origin}/oc`;
            const lumenOnboardingLink = `${origin}/lumen`;

            const lumenDelegatesList = (registrations || []).filter(
              (d) =>
                String(d.regId || "").toUpperCase().startsWith("RM-LMN-") ||
                String(d.paymentUTR || "").toUpperCase() === "LUMEN-ACQUIRED" ||
                String(d.referral || "").toUpperCase() === "LUMEN-MUN"
            );

            const handleAddRosterMember = async (e) => {
              e.preventDefault();
              const cleanEmail = secRosterForm.email.trim().toLowerCase();
              if (!cleanEmail || !cleanEmail.includes("@")) {
                notify("Enter a valid email address for the Secretariat member.", "error");
                return;
              }
              setSecRosterSaving(true);
              try {
                const res = await fetch("/api/admin/", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "ADMIN_ADD_SECRETARIAT_MEMBER",
                    
                    fullName: secRosterForm.fullName.trim(),
                    email: cleanEmail,
                    allottedRole: secRosterForm.allottedRole.trim() || "Secretariat Member",
                    department: secRosterForm.department.trim(),
                  }),
                });
                const json = await res.json();
                if (!res.ok || json.status !== "success") {
                  notify(json.message || "Could not add Secretariat member.", "error");
                } else {
                  setSecretariatRoster((prev) => {
                    const filtered = prev.filter((m) => (m.email || "").toLowerCase() !== cleanEmail);
                    return [json.member, ...filtered];
                  });
                  setSecRosterForm({ fullName: "", email: "", allottedRole: "USG Delegate Affairs", department: "" });
                  notify(json.message);
                }
              } catch (_) {
                notify("Network error adding Secretariat member.", "error");
              } finally {
                setSecRosterSaving(false);
              }
            };

            const handleDeleteRosterMember = async (member) => {
              if (!confirm(`Remove ${member.fullName || member.email} from the Secretariat Team?`)) return;
              try {
                const res = await fetch("/api/admin/", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "ADMIN_DELETE_SECRETARIAT_MEMBER",
                    
                    id: member.id,
                    email: member.email,
                  }),
                });
                const json = await res.json();
                if (res.ok && json.status === "success") {
                  setSecretariatRoster((prev) => prev.filter((m) => m.id !== member.id));
                  notify("Removed from Secretariat Team.");
                }
              } catch (_) {}
            };

            const officialCodes = Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : [];
            const onboardedCount = secretariatRoster.filter((m) => m.onboarded).length;

            return (
              <div className="space-y-5">
                {/* 1. ALL 3 DEDICATED ONBOARDING LINKS (SECRETARIAT + GOOGLE FORMS OC + LUMEN DELEGATES) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                  {/* Link 1: Secretariat Members */}
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-semibold">
                          1. Secretariat Members Link
                        </CardTitle>
                        <a
                          href="/secretariat/cards"
                          target="_blank"
                          rel="noreferrer"
                          className="h-7 px-2.5 rounded-md bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Printer className="h-3 w-3" />
                          <span>Print ID Cards</span>
                        </a>
                      </div>
                      <CardDescription className="text-xs text-zinc-400">
                        Secretariat members sign in, enter their allotted role &amp; UPI ID, and set up their custom referral code (₹300 cash pool).
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-black border border-[#262626] font-mono text-xs text-zinc-200">
                        <span className="truncate">{onboardingLink}</span>
                        <span className="text-[10px] text-zinc-500 shrink-0">
                          {onboardedCount}/{secretariatRoster.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          onClick={() => copyToClipboardSafe(onboardingLink, "Secretariat Link")}
                          className="flex-1 h-8 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                        >
                          Copy Link
                        </Button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Welcome to Resolve MUN 2.0 Secretariat!\n\nSign in here to complete your Secretariat profile, enter your allotted role, and set up your personal referral code (₹300 cash pool per verified delegate):\n${onboardingLink}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-[#262626] bg-black hover:bg-white/[0.04] text-xs font-medium text-white"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Link 2: OCs Registered via Google Forms */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">
                        2. Google Forms OC Onboarding Link
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400">
                        OCs who registered through Google Forms sign in to enter their department, school, DOB &amp; transport into the database.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-black border border-[#262626] font-mono text-xs text-zinc-200">
                        <span className="truncate">{ocOnboardingLink}</span>
                        <span className="text-[10px] text-zinc-500 shrink-0">
                          {ocApplications.length} OCs
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          onClick={() => copyToClipboardSafe(ocOnboardingLink, "OC Onboarding Link")}
                          className="flex-1 h-8 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                        >
                          Copy Link
                        </Button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Resolve MUN 2.0 Organizing Committee — Google Forms Database Onboarding:\n\nPlease sign in at the link below and fill out your OC department, contact details, DOB, and transport preference so your official OC pass is registered in the database:\n${ocOnboardingLink}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-[#262626] bg-black hover:bg-white/[0.04] text-xs font-medium text-white"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Link 3: Acquired Lumen Delegates */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">
                        3. Acquired Lumen Delegates Link
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400">
                        Acquired Lumen MUN delegates sign in, fill out their details &amp; 3 committee preferences (No transport included, fee waived).
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-black border border-[#262626] font-mono text-xs text-zinc-200">
                        <span className="truncate">{lumenOnboardingLink}</span>
                        <span className="text-[10px] text-zinc-500 shrink-0">
                          {lumenDelegatesList.length} Lumen
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          onClick={() => copyToClipboardSafe(lumenOnboardingLink, "Lumen Delegates Link")}
                          className="flex-1 h-8 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                        >
                          Copy Link
                        </Button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Welcome to Resolve MUN 2.0 (Official Lumen MUN Transfer)!\n\nPlease sign in at the Lumen Delegate Portal below to enter your personal details, select your 3 committee & portfolio preferences, and activate your official Resolve MUN 2.0 QR Gate Pass (Note: Transport is self-arranged for Lumen transfers):\n${lumenOnboardingLink}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-[#262626] bg-black hover:bg-white/[0.04] text-xs font-medium text-white"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* 2. MANUAL ADD SECRETARIAT MEMBER FORM */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base font-semibold">
                      Pre-Allot or Add Secretariat Member
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Members can self-onboard via the link above, or you can pre-enter their email &amp; allotted role here.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleAddRosterMember} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-zinc-400">Member Name</label>
                        <input
                          type="text"
                          value={secRosterForm.fullName}
                          onChange={(e) => setSecRosterForm((p) => ({ ...p, fullName: e.target.value }))}
                          placeholder="e.g. Vibhav Reddy"
                          className="w-full h-9 px-3 rounded-md bg-black border border-[#262626] text-xs text-white focus:border-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-zinc-400">Login Email *</label>
                        <input
                          type="email"
                          required
                          value={secRosterForm.email}
                          onChange={(e) => setSecRosterForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="member@gmail.com"
                          className="w-full h-9 px-3 rounded-md bg-black border border-[#262626] text-xs text-white font-mono focus:border-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-zinc-400">Allotted Role *</label>
                        <input
                          type="text"
                          required
                          list="sec-role-presets"
                          value={secRosterForm.allottedRole}
                          onChange={(e) => setSecRosterForm((p) => ({ ...p, allottedRole: e.target.value }))}
                          placeholder="e.g. USG Delegate Affairs"
                          className="w-full h-9 px-3 rounded-md bg-black border border-[#262626] text-xs text-white focus:border-white focus:outline-none"
                        />
                        <datalist id="sec-role-presets">
                          <option value="Founder" />
                          <option value="Co-Founder" />
                          <option value="Secretary General" />
                          <option value="Deputy Secretary General" />
                          <option value="Director General" />
                          <option value="Charge d'Affairs" />
                          <option value="Conference Lead" />
                          <option value="Chief Advisor" />
                          <option value="USG Policy" />
                          <option value="USG Partnerships and Strategy" />
                          <option value="USG Security" />
                          <option value="Chief Of Operations" />
                          <option value="USG Logistics" />
                          <option value="USG Design" />
                          <option value="USG Delegate Affairs" />
                          <option value="USG Content Creation" />
                          <option value="USG Marketing" />
                          <option value="USG Outreach" />
                          <option value="USG Editing" />
                          <option value="OC Head" />
                        </datalist>
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="submit"
                          disabled={secRosterSaving}
                          className="w-full h-9 bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer"
                        >
                          {secRosterSaving ? "Adding..." : "+ Add to Secretariat"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* 3. LIVE SECRETARIAT ROSTER TABLE (WITH REFERRAL CODES, PROFILE BIO & MOU DISPATCH) */}
                <Card>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base font-semibold">
                          Secretariat Roster &amp; Referral Performance ({secretariatRoster.length})
                        </CardTitle>
                        <CardDescription className="text-xs text-zinc-400 mt-0.5">
                          Manage Secretariat members, referral payouts, and official MOU dispatches.
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setMouInitialRecipients(null);
                            setMouComposerOpen(true);
                          }}
                          className="h-8 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                        >
                          <Mail className="h-3.5 w-3.5 mr-1.5" />
                          Send Sec MOU
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => exportCsv(secretariatRoster, "secretariat_roster")}
                          className="h-8 text-xs border-white/15 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Export CSV
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-y border-white/10 bg-zinc-950 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                            <th className="py-2.5 px-4">Member &amp; Badge Bio</th>
                            <th className="py-2.5 px-4">Allotted Role</th>
                            <th className="py-2.5 px-4">Status</th>
                            <th className="py-2.5 px-4">Contact &amp; School</th>
                            <th className="py-2.5 px-4">Referral Code &amp; Cash</th>
                            <th className="py-2.5 px-4">UPI ID (Payouts)</th>
                            <th className="py-2.5 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-xs">
                          {secretariatRoster.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-10 text-center text-zinc-500">
                                No Secretariat members onboarded yet. Share the Secretariat link above in your WhatsApp group!
                              </td>
                            </tr>
                          ) : (
                            secretariatRoster.map((m) => {
                              const em = (m.email || "").trim().toLowerCase();
                              const memberCodes = officialCodes.filter(
                                (c) => String(c.ownerEmail || "").trim().toLowerCase() === em && c.active !== false
                              );
                              const codeSet = new Set(memberCodes.map((c) => String(c.code || "").toUpperCase()));
                              const referredDels = (registrations || []).filter(
                                (r) => codeSet.has(String(r.referral || r.referralCode || "").toUpperCase())
                              );
                              const verifiedDels = referredDels.filter((r) => r.paymentStatus === "VERIFIED");
                              const cashEarned = verifiedDels.reduce((sum, r) => {
                                const cObj = memberCodes.find(
                                  (c) => String(c.code || "").toUpperCase() === String(r.referral || r.referralCode || "").toUpperCase()
                                );
                                const ts = new Date(r?.createdAt || r?.timestamp || 0).getTime();
                                const isPriority = Number.isFinite(ts) && ts > 0 && ts < new Date("2026-12-14T00:00:00+05:30").getTime();
                                if (isPriority) {
                                  const paid = Number(r?.registrationFee || 0);
                                  const disc = paid > 0 ? Math.max(0, Math.min(400, 2500 - paid)) : Math.max(0, Math.min(400, Number(cObj?.discountAmount || 0)));
                                  return sum + Math.max(0, 400 - disc);
                                }
                                const disc = Math.max(0, Math.min(300, Number(cObj?.discountAmount || 0)));
                                return sum + Math.max(0, 300 - disc);
                              }, 0);

                              return (
                                <tr key={m.id || m.email} className="hover:bg-white/[0.02]">
                                  <td className="py-3 px-4">
                                    <div className="flex items-start gap-2.5">
                                      {m.avatarUrl ? (
                                        <img
                                          src={m.avatarUrl}
                                          alt={m.fullName || "Avatar"}
                                          className="h-9 w-9 rounded-full object-cover border border-white/15 shrink-0 mt-0.5"
                                        />
                                      ) : (
                                        <div className="h-9 w-9 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-[11px] font-semibold text-zinc-400 shrink-0 mt-0.5">
                                          {(m.fullName || m.email || "?").slice(0, 2).toUpperCase()}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <div className="font-medium text-white">{m.fullName || "Pending Name"}</div>
                                        <div className="text-[11px] font-mono text-zinc-400 truncate max-w-[220px]">{m.email}</div>
                                        {m.instagram && (
                                          <div className="text-[10px] font-mono text-zinc-500">{m.instagram}</div>
                                        )}
                                        {m.bio && (
                                          <div className="text-[11px] text-zinc-400 mt-1 line-clamp-2 max-w-[260px]" title={m.bio}>
                                            “{m.bio}”
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 font-medium text-white">
                                    {m.allottedRole}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-[11px]">
                                    {m.onboarded ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                        Onboarded
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-zinc-500">
                                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
                                        Pending Login
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-zinc-300">
                                    <div>{m.phone || "—"}</div>
                                    <div className="text-[11px] text-zinc-500">
                                      {m.school || "—"}{m.grade ? ` · ${m.grade}` : ""}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    {memberCodes.length > 0 ? (
                                      <div className="space-y-0.5">
                                        <div className="font-mono font-bold text-white">
                                          {memberCodes.map((c) => c.code).join(", ")}
                                        </div>
                                        <div className="text-[11px] text-zinc-400 font-mono">
                                          {verifiedDels.length}/{referredDels.length} verified ·{" "}
                                          <strong className="text-white">₹{cashEarned.toLocaleString("en-IN")}</strong>
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] text-zinc-500">No code yet</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-[11px] text-zinc-300">
                                    {m.upiId || "—"}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setMouInitialRecipients([m]);
                                          setMouComposerOpen(true);
                                        }}
                                        className="h-7 px-2 text-xs border-white/15 text-zinc-200 hover:text-white cursor-pointer"
                                        title={`Send MOU email to ${m.fullName || m.email}`}
                                      >
                                        <Mail className="h-3 w-3 mr-1" />
                                        MOU
                                      </Button>
                                      {!m.onboarded && (
                                        <Button
                                          size="sm"
                                          onClick={async () => {
                                            setSecretariatRoster((prev) =>
                                              prev.map((row) =>
                                                row.id === m.id || row.email === m.email
                                                  ? { ...row, onboarded: true }
                                                  : row
                                              )
                                            );
                                            notify(`Approved ${m.fullName || m.email} in Secretariat Roster!`);
                                            await fetch("/api/admin/", {
                                              method: "POST",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({
                                                action: "ADMIN_APPROVE_SECRETARIAT_MEMBER",
                                                
                                                id: m.id,
                                                email: m.email,
                                              }),
                                            }).catch(() => {});
                                          }}
                                          className="h-7 px-2.5 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                                        >
                                          Approve
                                        </Button>
                                      )}
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDeleteRosterMember(m)}
                                        className="h-7 text-xs border-red-500/30 text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                <SecMouComposerModal
                  open={mouComposerOpen}
                  onClose={() => setMouComposerOpen(false)}
                  secretariatRoster={secretariatRoster}
                  initialRecipients={mouInitialRecipients}
                  onNotify={notify}
                />
              </div>
            );
          })()}

          {/* ===============================================================
              TAB: BROADCAST CRM (DIRECT EMAIL DISPATCH)
              =============================================================== */}
          {activeTab === "crm" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Official Communication & Broadcast CRM
                </CardTitle>
                <CardDescription className="text-xs text-zinc-400 mt-0.5">
                  Dispatch official announcements, background guides, and check-in credentials
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 text-amber-300 text-xs flex items-start gap-2.5 max-w-2xl">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <span className="font-semibold block text-white mb-0.5">Diplomatic Mailing Engine</span>
                    Dispatches official correspondence using the Resolve MUN Google Apps Script Web App. Ensure your deployment has <strong>Who has access: Anyone</strong> configured so API dispatches can be delivered smoothly.
                  </div>
                </div>

                <form onSubmit={handleSendCrm} className="space-y-4 max-w-2xl">
                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Recipient Audience
                    </label>
                    <select
                      value={crmRecipientMode}
                      onChange={(e) => setCrmRecipientMode(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-white/15 bg-zinc-900 text-sm text-white focus:outline-none"
                    >
                      <option value="ALL_DELEGATES">All Verified Delegates ({registrations.filter((r) => r.paymentStatus === "VERIFIED").length})</option>
                      <option value="UNASSIGNED_DELEGATES">Unallocated Delegates Only</option>
                      <option value="OC_APPLICANTS">Organizing Committee Applicants ({ocApplications.length})</option>
                      <option value="SEC_APPLICANTS">Secretariat Applicants ({secApplications.length})</option>
                      <option value="SINGLE">Direct Custom Address</option>
                    </select>
                  </div>

                  {crmRecipientMode === "SINGLE" && (
                    <div>
                      <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                        Destination Email
                      </label>
                      <input
                        type="email"
                        value={crmEmailTo}
                        onChange={(e) => setCrmEmailTo(e.target.value)}
                        placeholder="delegate@example.com"
                        required
                        className="w-full h-10 px-3 rounded-lg border border-white/15 bg-zinc-900 text-sm text-white font-mono focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Subject Line
                    </label>
                    <input
                      type="text"
                      value={crmSubject}
                      onChange={(e) => setCrmSubject(e.target.value)}
                      required
                      className="w-full h-10 px-3 rounded-lg border border-white/15 bg-zinc-900 text-sm text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Message Content (Plain Text / Markdown)
                    </label>
                    <textarea
                      rows={8}
                      value={crmMessageBody}
                      onChange={(e) => setCrmMessageBody(e.target.value)}
                      placeholder="Write your official communiqué..."
                      required
                      className="w-full p-3 rounded-lg border border-white/15 bg-zinc-900 text-sm text-white font-sans focus:outline-none leading-relaxed"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={crmSending}
                    className="h-10 px-6 bg-white hover:bg-zinc-200 text-black font-semibold text-xs uppercase tracking-wider gap-2 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{crmSending ? "Dispatching..." : "Send Communication"}</span>
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* ===============================================================
              TAB: SETTINGS (LIVE CONFERENCE TOGGLES & FEES)
              =============================================================== */}
          {activeTab === "settings" && (
            <div className="space-y-5">
            {/* Live Resend & Apps Script Daily Quota & Failover Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Mail className="h-4 w-4 text-emerald-400" />
                      Daily Email Quota &amp; Failover Monitor ({emailQuota?.date || "Today UTC"})
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Tracks Resend recipients (100/day free cap) and automatically fails over to Google Apps Script backup at 95/day or on 429.
                    </CardDescription>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                    emailQuota?.activeProvider === "apps_script"
                      ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                      : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                  }`}>
                    Active: {emailQuota?.activeProvider === "apps_script" ? "Apps Script Backup" : "Resend Primary"}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-white/10 bg-black/50 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-zinc-400">Resend Primary</span>
                      <span className="text-white font-bold tabular-nums">
                        {emailQuota?.resendCount ?? 0} / {emailQuota?.resendCap ?? 100}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          (emailQuota?.resendCount ?? 0) >= 90 ? "bg-red-400" : (emailQuota?.resendCount ?? 0) >= 70 ? "bg-amber-400" : "bg-emerald-400"
                        }`}
                        style={{ width: `${Math.min(100, Math.round(((emailQuota?.resendCount ?? 0) / (emailQuota?.resendCap || 100)) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-white/10 bg-black/50 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-zinc-400">Apps Script Backup</span>
                      <span className="text-white font-bold tabular-nums">
                        {emailQuota?.appsScriptCount ?? 0} / {emailQuota?.appsScriptCap ?? 100}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-400 transition-all"
                        style={{ width: `${Math.min(100, Math.round(((emailQuota?.appsScriptCount ?? 0) / (emailQuota?.appsScriptCap || 100)) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
                {emailQuota?.lastReason && (
                  <p className="m-0 text-[11px] font-mono text-amber-300/90">
                    Note: {emailQuota.lastReason}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { mode: "USE_RESEND", label: "Use Resend Primary" },
                    { mode: "FORCE_BACKUP", label: "Force Apps Script Backup (24h)" },
                    { mode: "RESET_COUNTERS", label: "Reset Daily Counters" },
                  ].map((btn) => (
                    <button
                      key={btn.mode}
                      type="button"
                      disabled={emailRoutingBusy}
                      onClick={async () => {
                        setEmailRoutingBusy(true);
                        try {
                          const r = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "ADMIN_UPDATE_EMAIL_ROUTING", mode: btn.mode }),
                          });
                          const j = await r.json().catch(() => ({}));
                          if (r.ok && j.emailQuota) {
                            setEmailQuota(j.emailQuota);
                            notify(`Email routing updated (${btn.label}).`);
                          } else {
                            notify(j.message || "Failed to update email routing", "error");
                          }
                        } catch (_) {
                          notify("Network error updating email routing", "error");
                        } finally {
                          setEmailRoutingBusy(false);
                        }
                      }}
                      className="h-8 px-3 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium text-zinc-200 hover:text-white cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      Live Conference Controls & Gateways
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400 mt-0.5">
                      Toggle active registration pathways and configure dynamic UPI payee pricing
                    </CardDescription>
                  </div>
                  <Button
                    onClick={handleSaveSettings}
                    disabled={settingsSaving}
                    className="h-8 px-4 bg-white hover:bg-zinc-200 text-black font-semibold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    {settingsSaving ? "Saving..." : "Save Settings"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 max-w-2xl">
                {/* 1. Core Conference Logistics & Identity (Dates, Venue, Prize Pool) */}
                <div className="space-y-3 pb-4 border-b border-white/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        Core Conference Identity &amp; Logistics
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Changes here update live everywhere: hero banner, digital passes, emails, WhatsApp messages, and attendee dashboard.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Conference Dates
                      </label>
                      <input
                        type="text"
                        value={siteSettings.conferenceDates || "26, 27 December 2026"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            conferenceDates: e.target.value,
                          }))
                        }
                        placeholder="e.g. 26, 27 December 2026"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Affects hero, passes, entry tracker &amp; emails
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Total Cash Prize (Total CP)
                      </label>
                      <input
                        type="text"
                        value={siteSettings.totalPrizePool || siteSettings.prizePool || "TBA"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            totalPrizePool: e.target.value,
                            prizePool: e.target.value,
                          }))
                        }
                        placeholder="e.g. TBA"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Displayed on stats counter (Total CP: TBA)
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Delegation Cash Prize (Delegation CP)
                      </label>
                      <input
                        type="text"
                        value={siteSettings.delegationPrizePool || "₹15,000"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            delegationPrizePool: e.target.value,
                          }))
                        }
                        placeholder="e.g. ₹25,000"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Displayed on Delegation pass card &amp; awards
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Full Venue Name (Official Diplomatic)
                      </label>
                      <input
                        type="text"
                        value={siteSettings.conferenceVenue || "TBA (To Be Announced)"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            conferenceVenue: e.target.value,
                          }))
                        }
                        placeholder="e.g. TBA (To Be Announced)"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Printed on official communications &amp; email confirmations
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Short Venue (For Digital Passes &amp; Tickers)
                      </label>
                      <input
                        type="text"
                        value={siteSettings.venueShort || "TBA"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            venueShort: e.target.value,
                          }))
                        }
                        placeholder="e.g. TBA"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Used on entry pass badges and ticker carousel
                      </span>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Full Physical Address &amp; Landmarks
                      </label>
                      <input
                        type="text"
                        value={siteSettings.venueAddress || "TBA (To Be Announced), Hyderabad"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            venueAddress: e.target.value,
                          }))
                        }
                        placeholder="Exact street address, survey number, landmarks"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-sans text-white focus:outline-none focus:border-white/40"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Google Maps Embed or Navigation URL
                      </label>
                      <input
                        type="text"
                        value={siteSettings.venueMapUrl || ""}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            venueMapUrl: e.target.value,
                          }))
                        }
                        placeholder="Google Maps link or search query"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none focus:border-white/40"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase font-semibold">
                        Official Liability &amp; Waiver Form URL (PDF / Google Drive Link)
                      </label>
                      <input
                        type="text"
                        value={siteSettings.liabilityFormUrl || "/liability-waiver.pdf"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            liabilityFormUrl: e.target.value,
                          }))
                        }
                        placeholder="Paste Google Drive link or /liability-waiver.pdf"
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none focus:border-white/40"
                      />
                      <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                        Attached automatically on /lumen, /oc, Delegation quote requests, and Delegate dashboard
                      </span>
                    </div>
                  </div>
                </div>

                {/* Registration Switches */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                      Registration Pathway Toggles
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const closing = siteSettings.registrationsOpen !== false;
                          const res = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              
                              action: "ADMIN_BULK_ACTION",
                              bulkType: closing ? "CLOSE_ALL_REGISTRATIONS" : "OPEN_ALL_REGISTRATIONS",
                            }),
                          });
                          if (res.ok) {
                            const nextOpen = !closing;
                            setSiteSettings((prev) => ({
                              ...prev,
                              registrationsOpen: nextOpen,
                              delegateOpen: nextOpen,
                              delegationOpen: nextOpen,
                              ocOpen: nextOpen,
                              secretariatOpen: nextOpen,
                            }));
                            try {
                              sessionStorage.removeItem("resolve_settings_cache_v2");
                              sessionStorage.removeItem("resolve_settings_cache_v3");
                            } catch (_) {}
                            notify(nextOpen ? "All registrations OPENED live." : "All registrations CLOSED live.");
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-white/20 bg-white text-black text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                      >
                        {siteSettings.registrationsOpen !== false ? "Close All Registrations" : "Open All Registrations"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm("Mark all pending delegate payments as VERIFIED?")) return;
                          const res = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              
                              action: "ADMIN_BULK_ACTION",
                              bulkType: "VERIFY_ALL_PENDING_PAYMENTS",
                            }),
                          });
                          if (res.ok) {
                            notify("All pending payments verified.");
                            fetchAdminData(true);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-white/20 bg-zinc-900 text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Verify All Pending
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              
                              action: "ADMIN_HEALTH_CHECK",
                            }),
                          });
                          const data = await res.json();
                          if (data?.health) {
                            const okCount = Object.values(data.health.tables || {}).filter((t) => t.ok).length;
                            const total = Object.keys(data.health.tables || {}).length;
                            notify(`Backend Health: ${okCount}/${total} Supabase tables online · Settings synced: ${data.health.settingsSynced ? "YES" : "NO"}`);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-white/20 bg-zinc-900 text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Check Backend Health
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: "registrationsOpen", label: "Master Registrations Switch (All)" },
                      { key: "delegateOpen", label: "Delegate Registration" },
                      { key: "delegationOpen", label: "Delegation Registration" },
                      { key: "ocOpen", label: "Organizing Committee (OC)" },
                      { key: "secretariatOpen", label: "Secretariat Applications" },
                      { key: "ebOpen", label: "Executive Board (EB)" },
                      { key: "socialsOpen", label: "Socials Pass" },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-zinc-900/50 cursor-pointer"
                      >
                        <span className="text-xs text-zinc-200 font-medium">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(siteSettings[item.key])}
                          onChange={(e) =>
                            setSiteSettings((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-white cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Pricing Fields */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                    Pricing & Settlement Variables (INR)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        Delegate Base Fee
                      </label>
                      <input
                        type="text"
                        value={siteSettings.delegateFee ?? "2670"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            delegateFee: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        Max Referral Discount
                      </label>
                      <input
                        type="text"
                        value={siteSettings.maxDiscount ?? "300"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            maxDiscount: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        Delegation Per Head
                      </label>
                      <input
                        type="text"
                        value={siteSettings.delegationFee || "2200"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            delegationFee: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        OC Application Fee
                      </label>
                      <input
                        type="text"
                        value={siteSettings.ocFeeFull || "1500"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            ocFeeFull: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* UPI Receiver Info */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                    UPI Receiver Credentials
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        UPI VPA Address
                      </label>
                      <input
                        type="text"
                        value={siteSettings.upiId || "9618768589@nyes"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            upiId: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs font-mono text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-1 uppercase">
                        Payee Verified Name
                      </label>
                      <input
                        type="text"
                        value={siteSettings.upiPayee || "Nukala Sai Teja"}
                        onChange={(e) =>
                          setSiteSettings((prev) => ({
                            ...prev,
                            upiPayee: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Shortcut to Dedicated Referrals & RES Points Tab */}
                <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                      Referral Codes &amp; RES Points Engine
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Manage official ambassador codes, custom fees, delegate referral links, and stall coupon payouts in the dedicated tab.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setActiveTab("referrals")}
                    className="h-8 bg-white hover:bg-zinc-200 text-black text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
                  >
                    Open Referrals &amp; RES →
                  </Button>
                </div>
              </CardContent>
            </Card>
            </div>
          )}

          {/* ===============================================================
              TAB: DEDICATED REFERRAL CODES & RES POINTS ENGINE
              =============================================================== */}
          {activeTab === "referrals" && (() => {
            const officialCodes = Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : [];

            // Count live usage per referral code across all registrations
            const usageByCode = {};
            (registrations || []).forEach((r) => {
              const code = String(r.referralCode || r.referral_code || "").trim().toUpperCase();
              if (!code) return;
              if (!usageByCode[code]) usageByCode[code] = { total: 0, verified: 0, pending: 0, delegates: [] };
              usageByCode[code].total += 1;
              const ver = isReferralVerified(r);
              if (ver) usageByCode[code].verified += 1;
              else usageByCode[code].pending += 1;
              usageByCode[code].delegates.push(r);
            });

            // Build Delegate Personal Referral & RES Points Leaderboard
            const delegateLeaderboard = (registrations || [])
              .map((d) => {
                const regId = d.regId || d.delegateId || d.id || "";
                const personalCode = getDelegateReferralCode(regId, d.email);
                const couponCode = getStallCouponCode(regId, d.email);
                const stats = usageByCode[personalCode] || { total: 0, verified: 0, pending: 0 };
                // Exclude self-referrals from verified/total if same email used own code
                const nonSelf = (stats.delegates || []).filter(
                  (refDel) => String(refDel.email || "").toLowerCase() !== String(d.email || "").toLowerCase()
                );
                const verifiedCount = nonSelf.filter((refDel) => isReferralVerified(refDel)).length;
                const pendingCount = nonSelf.length - verifiedCount;
                const activePoints = verifiedCount * RES_POINTS_PER_REFERRAL;
                const couponValue = activePoints * RES_POINT_RUPEE_VALUE;
                return {
                  id: regId,
                  name: d.fullName || d.name || "Delegate",
                  email: d.email || "",
                  personalCode,
                  couponCode,
                  total: nonSelf.length,
                  verifiedCount,
                  pendingCount,
                  activePoints,
                  couponValue,
                };
              })
              .sort((a, b) => b.activePoints - a.activePoints || b.total - a.total);

            const totalReferredSignups = Object.values(usageByCode).reduce((sum, u) => sum + u.total, 0);
            const totalActiveResPoints = delegateLeaderboard.reduce((sum, d) => sum + d.activePoints, 0);
            const totalCouponLiability = totalActiveResPoints * RES_POINT_RUPEE_VALUE;

            const persistReferralCodes = async (updatedCodes, toastMsg) => {
              setSiteSettings((prev) => ({ ...prev, referralCodes: updatedCodes }));
              try {
                const res = await fetch("/api/admin/", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    
                    action: "UPDATE_REFERRAL_CODES",
                    referralCodes: updatedCodes,
                  }),
                });
                if (res.ok) {
                  try {
                    sessionStorage.removeItem("resolve_settings_cache_v2");
                    sessionStorage.removeItem("resolve_settings_cache_v3");
                  } catch (_) {}
                  notify(toastMsg || "Referral codes published live.");
                } else {
                  notify("Failed to publish referral codes.", "error");
                }
              } catch (_) {
                notify("Network error saving referral codes.", "error");
              }
            };

            return (
              <div className="space-y-6">
                {/* Top KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Card className="p-4 bg-zinc-950 border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                      Official Codes
                    </span>
                    <span className="text-2xl font-bold font-mono text-white mt-1 block">
                      {officialCodes.filter((c) => c.active !== false).length}
                      <span className="text-xs text-zinc-500 font-normal ml-1">/ {officialCodes.length}</span>
                    </span>
                  </Card>
                  <Card className="p-4 bg-zinc-950 border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                      Referred Signups
                    </span>
                    <span className="text-2xl font-bold font-mono text-white mt-1 block">
                      {totalReferredSignups}
                    </span>
                  </Card>
                  <Card className="p-4 bg-zinc-950 border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                      Active RES Points
                    </span>
                    <span className="text-2xl font-bold font-mono text-white mt-1 block">
                      {totalActiveResPoints.toLocaleString("en-IN")}
                    </span>
                  </Card>
                  <Card className="p-4 bg-zinc-950 border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                      Stall Coupons (₹)
                    </span>
                    <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
                      ₹{totalCouponLiability.toLocaleString("en-IN")}
                    </span>
                  </Card>
                </div>

                {/* Official Referral Code Builder */}
                <Card className="bg-zinc-950 border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-white">
                      Create Official Referral Code
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400">
                      Create ambassador or partner referral codes with custom checkout pricing. Changes publish live immediately.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                      <input
                        type="text"
                        placeholder="CODE (e.g. RESOLVE500)"
                        value={newRefCode.code}
                        onChange={(e) => setNewRefCode((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                        className="h-9 px-3 rounded-lg border border-white/15 bg-black text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                      />
                      <input
                        type="text"
                        placeholder="Ambassador / Partner Name"
                        value={newRefCode.ambassador}
                        onChange={(e) => setNewRefCode((prev) => ({ ...prev, ambassador: e.target.value }))}
                        className="h-9 px-3 rounded-lg border border-white/15 bg-black text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                      />
                      <input
                        type="number"
                        placeholder="Final Fee (₹)"
                        value={newRefCode.finalFee}
                        onChange={(e) => setNewRefCode((prev) => ({ ...prev, finalFee: Number(e.target.value) }))}
                        className="h-9 px-3 rounded-lg border border-white/15 bg-black text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
                          setNewRefCode((prev) => ({ ...prev, code: `RM26-${rand}` }));
                        }}
                        className="h-9 border-white/15 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-mono cursor-pointer"
                      >
                        Auto-Generate
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newRefCode.code.trim()) {
                            notify("Please enter a referral code", "error");
                            return;
                          }
                          const cleanCode = newRefCode.code.trim().toUpperCase();
                          const currentCodes = [...officialCodes];
                          const idx = currentCodes.findIndex((c) => (c.code || "").toUpperCase() === cleanCode);
                          const entry = {
                            code: cleanCode,
                            ambassador: newRefCode.ambassador.trim() || "Ambassador",
                            finalFee: Number(newRefCode.finalFee || 2670),
                            active: true,
                          };
                          if (idx >= 0) currentCodes[idx] = entry;
                          else currentCodes.unshift(entry);
                          setNewRefCode({ code: "", ambassador: "", finalFee: 2350, active: true });
                          persistReferralCodes(currentCodes, `Published code ${cleanCode} (₹${entry.finalFee}) live.`);
                        }}
                        className="h-9 bg-white hover:bg-zinc-200 text-black text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        + Create &amp; Publish
                      </Button>
                    </div>

                    {/* Official Referral Codes Table */}
                    <div className="rounded-lg border border-white/10 overflow-x-auto bg-black">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-zinc-900 border-b border-white/10 text-zinc-400 font-mono text-[10px] uppercase">
                            <th className="px-3 py-2.5">Code</th>
                            <th className="px-3 py-2.5">Ambassador / Partner</th>
                            <th className="px-3 py-2.5">Fee (INR)</th>
                            <th className="px-3 py-2.5">Uses</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {officialCodes.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-6 text-center text-zinc-500 text-xs">
                                No official referral codes configured yet.
                              </td>
                            </tr>
                          ) : (
                            officialCodes.map((rc, idx) => {
                              const codeKey = String(rc.code || "").toUpperCase();
                              const uses = usageByCode[codeKey]?.total || 0;
                              return (
                                <tr key={codeKey || idx} className="hover:bg-zinc-900/40">
                                  <td className="px-3 py-2.5 font-mono font-bold text-white">
                                    {codeKey}
                                  </td>
                                  <td className="px-3 py-2.5 text-zinc-300">
                                    {rc.ambassador || "Ambassador"}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-emerald-400 font-semibold">
                                    ₹{Number(rc.finalFee || 2670).toLocaleString("en-IN")}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-white">
                                    {uses}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = officialCodes.map((c, i) =>
                                          i === idx ? { ...c, active: c.active === false ? true : false } : c
                                        );
                                        persistReferralCodes(updated, `Updated status for ${codeKey}.`);
                                      }}
                                      className={cn(
                                        "px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border transition-colors",
                                        rc.active !== false
                                          ? "bg-emerald-950/30 text-emerald-400 border-emerald-500/30"
                                          : "bg-zinc-800 text-zinc-500 border-white/10"
                                      )}
                                    >
                                      {rc.active !== false ? "Active" : "Disabled"}
                                    </button>
                                  </td>
                                  <td className="px-3 py-2.5 text-right flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const url = `${window.location.origin}/?open=delegate&ref=${encodeURIComponent(codeKey)}`;
                                        navigator.clipboard?.writeText(url);
                                        notify(`Copied invite link for ${codeKey}`);
                                      }}
                                      className="px-2 py-1 rounded border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-[10px] font-mono text-zinc-200 cursor-pointer"
                                    >
                                      Copy Link
                                    </button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => {
                                        const updated = officialCodes.filter((_, i) => i !== idx);
                                        persistReferralCodes(updated, `Deleted referral code ${codeKey}.`);
                                      }}
                                      className="h-7 w-7 text-zinc-500 hover:text-red-400 cursor-pointer"
                                      title="Delete code"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Delegate Personal Referral & RES Points Leaderboard */}
                <Card className="bg-zinc-950 border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-white">
                      Delegate Referrals &amp; RES Points Stall Coupons
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-400">
                      Every registered delegate automatically gets a personal RES-XXXX referral link. 400 RES Points per verified referral · 1 RES = ₹0.25 (₹100 Stall Coupon).
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-lg border border-white/10 overflow-x-auto bg-black">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-zinc-900 border-b border-white/10 text-zinc-400 font-mono text-[10px] uppercase">
                            <th className="px-3 py-2.5">Delegate</th>
                            <th className="px-3 py-2.5">Personal Code</th>
                            <th className="px-3 py-2.5">Stall Coupon</th>
                            <th className="px-3 py-2.5">Referrals (Ver / Pend)</th>
                            <th className="px-3 py-2.5">RES Points</th>
                            <th className="px-3 py-2.5 text-right">Coupon Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {delegateLeaderboard.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-6 text-center text-zinc-500 text-xs">
                                No delegates registered yet.
                              </td>
                            </tr>
                          ) : (
                            delegateLeaderboard.slice(0, 50).map((row) => (
                              <tr key={row.id || row.email} className="hover:bg-zinc-900/40">
                                <td className="px-3 py-2.5">
                                  <div className="font-semibold text-white">{row.name}</div>
                                  <div className="text-[10px] font-mono text-zinc-500">{row.email}</div>
                                </td>
                                <td className="px-3 py-2.5 font-mono text-white font-bold">
                                  {row.personalCode}
                                </td>
                                <td className="px-3 py-2.5 font-mono text-zinc-300">
                                  {row.couponCode}
                                </td>
                                <td className="px-3 py-2.5 font-mono text-zinc-300">
                                  <span className="text-white font-bold">{row.verifiedCount}</span>
                                  <span className="text-zinc-500"> / {row.pendingCount}</span>
                                </td>
                                <td className="px-3 py-2.5 font-mono font-bold text-white">
                                  {row.activePoints.toLocaleString("en-IN")} RES
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-400">
                                  ₹{row.couponValue.toLocaleString("en-IN")}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })()}

          {/* ===============================================================
              TAB: ALLOCATION TRANSFERS (PRE-APPROVAL QUEUE · RESEND STYLE)
              =============================================================== */}
          {/* ===============================================================
              TAB: REALLOCATION REQUESTS (APPROVE & ALLOT OR DECLINE)
              =============================================================== */}
          {activeTab === "reallocations" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="m-0 text-lg font-semibold tracking-tight text-white">
                    Reallocation Requests ({reallocationRequests.length})
                  </h2>
                  <p className="m-0 text-xs text-zinc-500 mt-0.5">
                    Review delegate reallocation requests. Approving automatically updates their committee &amp; portfolio and emails them.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fetchAdminData(true)}
                  className="h-8 border-[#26262a] bg-black text-zinc-300 hover:text-white text-xs cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Refresh
                </Button>
              </div>

              <div className="rounded-lg border border-[#1c1c20] bg-black overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#18181b] text-[11px] text-zinc-500 font-medium">
                        <th className="py-3 px-4 font-medium">Delegate</th>
                        <th className="py-3 px-4 font-medium">Current Allotment</th>
                        <th className="py-3 px-4 font-medium">Requested Change</th>
                        <th className="py-3 px-4 font-medium">Reason</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141418]">
                      {reallocationRequests.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-zinc-500">
                            No reallocation requests submitted yet.
                          </td>
                        </tr>
                      ) : (
                        reallocationRequests.map((req, idx) => {
                          const st = String(req.status || "PENDING").toUpperCase();
                          const isBusy = reallocBusyId === (req.id || req.email);
                          const handleDecision = async (decision) => {
                            setReallocBusyId(req.id || req.email);
                            try {
                              const res = await fetch("/api/admin/", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "HANDLE_REALLOCATION",
                                  requestId: req.id,
                                  decision,
                                  email: req.email,
                                  regId: req.regId,
                                  fullName: req.fullName,
                                  committee: req.requestedCommittee,
                                  portfolio: req.requestedPortfolio || "Delegate",
                                }),
                              });
                              const j = await res.json();
                              if (res.ok && j.status === "success") {
                                setReallocationRequests((prev) =>
                                  prev.map((x) => (x.id === req.id ? { ...x, status: decision } : x))
                                );
                                notify(j.message || `Reallocation ${decision.toLowerCase()}.`);
                              } else {
                                notify(j.message || "Failed to update reallocation.", "error");
                              }
                            } catch (e) {
                              notify(e.message || "Network error.", "error");
                            } finally {
                              setReallocBusyId("");
                            }
                          };

                          return (
                            <tr key={req.id || idx} className="hover:bg-[#08080b] transition-colors">
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-medium text-white">{req.fullName || "Delegate"}</div>
                                <div className="text-[11px] text-zinc-400">{req.email}</div>
                                <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                                  {req.regId || "—"} {req.createdAt ? `· ${formatDisplayDate(req.createdAt)}` : ""}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <div className="text-zinc-300 font-medium">{req.currentCommittee || "Unassigned"}</div>
                                <div className="text-[11px] text-zinc-500">{req.currentPortfolio || "—"}</div>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <div className="text-white font-semibold">{req.requestedCommittee || "—"}</div>
                                <div className="text-[11px] text-emerald-400">{req.requestedPortfolio || "Any available"}</div>
                              </td>
                              <td className="py-3.5 px-4 align-top max-w-[260px]">
                                <p className="m-0 text-zinc-300 leading-relaxed whitespace-pre-wrap">{req.reason || "—"}</p>
                              </td>
                              <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 text-[11px] font-medium",
                                    st === "APPROVED" ? "text-emerald-400" : st === "DECLINED" ? "text-red-400" : "text-amber-400"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full",
                                      st === "APPROVED" ? "bg-emerald-400" : st === "DECLINED" ? "bg-red-400" : "bg-amber-400"
                                    )}
                                  />
                                  {st === "APPROVED" ? "Approved" : st === "DECLINED" ? "Declined" : "Pending"}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {st !== "APPROVED" && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleDecision("APPROVED")}
                                      className="h-7 px-2.5 rounded-md bg-white text-black text-[11px] font-semibold hover:bg-zinc-200 cursor-pointer disabled:opacity-50"
                                    >
                                      {isBusy ? "..." : "Approve & Allot"}
                                    </button>
                                  )}
                                  {st !== "DECLINED" && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleDecision("DECLINED")}
                                      className="h-7 px-2.5 rounded-md border border-[#26262a] bg-black text-zinc-300 hover:text-red-400 hover:border-red-500/40 text-[11px] font-medium cursor-pointer disabled:opacity-50"
                                    >
                                      Decline
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "transfers" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="m-0 text-lg font-semibold tracking-tight text-white">
                    Allocation Transfer Requests
                  </h2>
                  <p className="m-0 text-xs text-zinc-500 mt-0.5">
                    Mandatory pre-approval queue before delegates can transfer or sell seats. Approving or rejecting emails both parties automatically.
                  </p>
                </div>
                <a
                  href="/transfer"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-md border border-[#242428] bg-[#0a0a0c] text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1.5"
                >
                  <span>Open Public Form ↗</span>
                </a>
              </div>

              <div className="rounded-lg border border-[#1c1c20] bg-black overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#18181b] text-[11px] text-zinc-500 font-medium">
                        <th className="py-3 px-4 font-medium">Request &amp; Mode</th>
                        <th className="py-3 px-4 font-medium">Current Holder (Seller)</th>
                        <th className="py-3 px-4 font-medium">Incoming Delegate (Buyer)</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141418]">
                      {transferRequests.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-zinc-500">
                            No allocation transfer requests submitted yet.
                          </td>
                        </tr>
                      ) : (
                        transferRequests.map((tr) => {
                          const isLumenReq = String(tr.registration_mode || "").toLowerCase().includes("lumen");
                          const handleTransferDecision = async (newStatus) => {
                            const note =
                              newStatus === "Rejected"
                                ? window.prompt(`Optional reason for declining ${tr.request_id}:`, "") ?? ""
                                : "";
                            try {
                              const res = await fetch("/api/transfer/", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: tr.id,
                                  requestId: tr.request_id,
                                  status: newStatus,
                                  adminNote: note,
                                }),
                              });
                              const j = await res.json();
                              if (res.ok && j.success) {
                                setTransferRequests((prev) =>
                                  prev.map((row) =>
                                    row.id === tr.id ? { ...row, status: newStatus, admin_note: note } : row
                                  )
                                );
                                notify(`Transfer ${tr.request_id} marked ${newStatus} & both parties emailed.`);
                              } else {
                                notify(j.message || "Update failed", "error");
                              }
                            } catch (_) {
                              notify("Network error updating transfer request", "error");
                            }
                          };

                          return (
                            <tr key={tr.id} className="hover:bg-[#08080b] transition-colors">
                              <td className="py-3.5 px-4 align-top">
                                <div className="font-mono text-white font-semibold">{tr.request_id}</div>
                                <div className={`text-[11px] mt-0.5 ${isLumenReq ? "text-amber-400" : "text-zinc-400"}`}>
                                  {tr.registration_mode}
                                </div>
                                {tr.agreed_amount && (
                                  <div className="text-[11px] text-zinc-500 mt-0.5">
                                    Proposed: {tr.agreed_amount}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <div className="text-white font-medium">{tr.seller_name}</div>
                                <div className="text-zinc-400 text-[11px]">{tr.seller_email}</div>
                                <div className="text-zinc-500 text-[11px] font-mono mt-0.5">
                                  {tr.seller_reg_id} · {tr.seller_phone}
                                </div>
                                {tr.transfer_reason && (
                                  <div className="text-zinc-500 text-[11px] mt-1 max-w-xs line-clamp-2">
                                    Reason: {tr.transfer_reason}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <div className="text-white font-medium">{tr.buyer_name}</div>
                                <div className="text-zinc-400 text-[11px]">{tr.buyer_email} · {tr.buyer_phone}</div>
                                <div className="text-zinc-500 text-[11px] mt-0.5">
                                  {tr.buyer_school} {tr.buyer_grade ? `· ${tr.buyer_grade}` : ""}
                                </div>
                                <div className="text-zinc-500 text-[11px] mt-0.5">
                                  Parent: {tr.buyer_emergency_name} ({tr.buyer_emergency_phone})
                                </div>
                                <div className="text-zinc-500 text-[11px] mt-0.5">
                                  Prefs: {[tr.buyer_pref1, tr.buyer_pref2, tr.buyer_pref3].filter(Boolean).join(" · ") || "—"}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 text-[11px] font-medium",
                                    tr.status === "Approved"
                                      ? "text-emerald-400"
                                      : tr.status === "Rejected"
                                      ? "text-red-400"
                                      : "text-amber-400"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full",
                                      tr.status === "Approved"
                                        ? "bg-emerald-400"
                                        : tr.status === "Rejected"
                                        ? "bg-red-400"
                                        : "bg-amber-400"
                                    )}
                                  />
                                  {tr.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {tr.status !== "Approved" && (
                                    <button
                                      type="button"
                                      onClick={() => handleTransferDecision("Approved")}
                                      className="h-7 px-2.5 rounded-md bg-white text-black text-[11px] font-semibold hover:bg-zinc-200 cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  {tr.status !== "Rejected" && (
                                    <button
                                      type="button"
                                      onClick={() => handleTransferDecision("Rejected")}
                                      className="h-7 px-2.5 rounded-md border border-[#26262a] bg-black text-zinc-300 hover:text-red-400 hover:border-red-500/40 text-[11px] font-medium cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB: ALLOCATIONS MATRIX & SEAT CAPACITIES
              =============================================================== */}
          {activeTab === "allocations" && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Committee Capacities &amp; Allocation Matrix
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400 mt-0.5">
                        Configure committee seat caps, monitor delegate counts, and attach background guides
                      </CardDescription>
                    </div>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleSaveCapacities}
                      disabled={capacitiesSaving}
                      className="h-8 gap-1.5 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {capacitiesSaving ? "Saving..." : "Save Seat Capacities"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 6 Official Committees Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {COMMITTEES_CONFIG.map((comm) => {
                      const maxCapacity = committeeCapacities[comm.id] ?? comm.totalSeats;
                      const occupied = registrations.filter(
                        (d) => (d.allocatedCommittee || "").toUpperCase() === comm.id.toUpperCase()
                      ).length;
                      const percent = Math.min(100, Math.round((occupied / maxCapacity) * 100));
                      const docs = committeeDocuments[comm.id] || [];

                      return (
                        <div
                          key={comm.id}
                          className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 space-y-3 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className="text-xs font-mono border-white/20 text-white font-bold">
                                {comm.id}
                              </Badge>
                              <span className="text-[10px] font-mono text-zinc-400">
                                {occupied} / {maxCapacity} seats ({percent}%)
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-white mt-1.5 line-clamp-1">
                              {comm.name}
                            </h3>
                            <p className="text-[11px] text-zinc-400 mt-0.5">{comm.type}</p>
                            <Progress value={percent} className="h-1.5 mt-3" />
                          </div>

                          <div className="space-y-2 pt-2 border-t border-white/10">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Total Seat Limit:</span>
                              <input
                                type="number"
                                min={5}
                                max={300}
                                value={maxCapacity}
                                onChange={(e) =>
                                  setCommitteeCapacities((prev) => ({
                                    ...prev,
                                    [comm.id]: parseInt(e.target.value) || 0,
                                  }))
                                }
                                className="w-20 h-7 px-2 rounded border border-white/15 bg-black text-right text-xs font-mono text-white focus:outline-none"
                              />
                            </div>

                            {/* Background Guides & Documents */}
                            <div className="text-[11px] space-y-1">
                              <span className="text-zinc-500 font-mono block">Background Guides &amp; Resources:</span>
                              {docs.length === 0 ? (
                                <span className="text-zinc-600 italic block">No guides attached</span>
                              ) : (
                                docs.map((doc, idx) => (
                                  <a
                                    key={idx}
                                    href={doc.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-cyan-400 hover:underline flex items-center gap-1 truncate"
                                  >
                                    <FileText className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{doc.title}</span>
                                  </a>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Committee Resource Folder / Link */}
                  <div className="rounded-xl border border-white/10 bg-black/60 p-4 space-y-3">
                    <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                      <FolderPlus className="h-4 w-4 text-cyan-400" />
                      Attach Background Guide / Study Document to Committee
                    </h4>
                    <form onSubmit={handleUploadDossier} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="text-[10px] font-mono text-zinc-400 block mb-1">Committee</label>
                        <select
                          value={newDossierFile.committee}
                          onChange={(e) => setNewDossierFile({ ...newDossierFile, committee: e.target.value })}
                          className="w-full h-8 px-2 rounded border border-white/15 bg-zinc-900 text-xs text-white focus:outline-none"
                        >
                          {COMMITTEES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-zinc-400 block mb-1">Document Title</label>
                        <input
                          type="text"
                          placeholder="e.g. DISEC Background Guide 2026"
                          value={newDossierFile.title}
                          onChange={(e) => setNewDossierFile({ ...newDossierFile, title: e.target.value })}
                          className="w-full h-8 px-2.5 rounded border border-white/15 bg-zinc-900 text-xs text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-zinc-400 block mb-1">Google Drive / File URL</label>
                        <input
                          type="url"
                          placeholder="https://drive.google.com/..."
                          value={newDossierFile.url}
                          onChange={(e) => setNewDossierFile({ ...newDossierFile, url: e.target.value })}
                          className="w-full h-8 px-2.5 rounded border border-white/15 bg-zinc-900 text-xs text-white focus:outline-none font-mono"
                        />
                      </div>
                      <Button
                        type="submit"
                        className="h-8 bg-white hover:bg-zinc-200 text-black text-xs font-semibold cursor-pointer"
                      >
                        <FileUp className="h-3.5 w-3.5 mr-1" />
                        Attach Guide / Document
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ===============================================================
              TAB: ULTRA-FAST GATEKEEPER PASS SCANNER (2 SCANS/SEC)
              =============================================================== */}
          {activeTab === "scanner" && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <QrCode className="h-5 w-5 text-emerald-400" />
                        Ultra-Fast Entry Pass Scanner &amp; Gatekeeper
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400 mt-0.5">
                        Target throughput: 2 passes/sec with instant Web Audio synthesizer chime and zero-lag check-in
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/scan/"
                        target="_blank"
                        className="h-8 px-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-950/40 text-emerald-400 text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <span>Launch Camera Scanner</span>
                        <ExternalLink className="h-3 w-3 ml-0.5 opacity-60" />
                      </Link>

                      <select
                        value={scannerMode}
                        onChange={(e) => {
                          setScannerMode(e.target.value);
                          setScanResult(null);
                        }}
                        className="h-8 px-2.5 rounded-md border border-[#262626] bg-black text-xs text-white font-mono focus:outline-none"
                      >
                        <option value="GATE">GATE ENTRY SCANNER</option>
                        <option value="BUS">BUS / TRANSPORT SCANNER</option>
                      </select>

                      <select
                        value={scannerDay}
                        onChange={(e) => setScannerDay(e.target.value)}
                        className="h-8 px-2.5 rounded-md border border-[#262626] bg-black text-xs text-white font-mono focus:outline-none"
                      >
                        <option value="Day 1">Day 1 · 26 Dec</option>
                        <option value="Day 2">Day 2 · 27 Dec</option>
                      </select>
                      <select
                        value={scannerActionType}
                        onChange={(e) => setScannerActionType(e.target.value)}
                        className="h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-xs text-white font-mono focus:outline-none"
                      >
                        <option value="ENTRY">ENTRY (Check-In)</option>
                        <option value="EXIT">EXIT (Check-Out)</option>
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Scanner Console Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left: Instant Barcode / Handheld Scanner Input */}
                    <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                          Handheld / Hardware Scanner
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded">
                          Continuous Mode Active
                        </span>
                      </div>

                      <p className="text-xs text-zinc-400">
                        Scan directly with any USB/Bluetooth 2D barcode gun, or paste / type Registration ID below. Auto-submits on Enter.
                      </p>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleExecuteScanCheckIn(scannerInput);
                        }}
                        className="space-y-3"
                      >
                        <input
                          ref={scannerInputRef}
                          type="text"
                          placeholder="Point barcode scanner here or enter RM26-DEL-1001..."
                          value={scannerInput}
                          onChange={(e) => setScannerInput(e.target.value)}
                          autoFocus
                          className="w-full h-12 px-4 rounded-xl border border-emerald-500/40 bg-black text-sm text-white font-mono placeholder-zinc-600 focus:outline-none focus:border-emerald-400 transition-colors shadow-inner"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            type="submit"
                            className="flex-1 h-9 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1.5" />
                            Confirm Check-In
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => playSuccessChime()}
                            className="h-9 px-3 text-xs border-white/15 text-zinc-300 cursor-pointer"
                            title="Test Chime Audio"
                          >
                            <Volume2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </form>
                    </div>

                    {/* Right: Live Feedback Display */}
                    <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-5 flex flex-col justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                        Immediate Gatekeeper Verification
                      </span>

                      {scanResult ? (
                        <div className="my-auto py-3 space-y-2 text-center animate-in fade-in zoom-in-95 duration-150">
                          <div
                            className={cn(
                              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase",
                              scanResult.status === "VALID" || scanResult.status === "BUS_VALID"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : "bg-red-500/20 text-red-300 border border-red-500/40"
                            )}
                          >
                            {scanResult.status === "VALID" || scanResult.status === "BUS_VALID" ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            {scanResult.status === "BUS_VALID"
                              ? "BUS BOARDING AUTHORIZED"
                              : scanResult.status === "NO_TRANSPORT"
                              ? "NO TRANSPORT PASS (SELF COMMUTE / LUMEN)"
                              : scanResult.status === "VALID"
                              ? "ADMISSION AUTHORIZED"
                              : "UNRECOGNIZED PASS"}
                          </div>

                          <h3 className="text-xl font-bold text-white">
                            {scanResult.delegate?.fullName || scanResult.code}
                          </h3>

                          {scanResult.delegate && (
                            <div className="space-y-1 text-xs text-zinc-300 font-mono">
                              <p>
                                <strong className="text-white">{scanResult.delegate.allocatedCommittee || "DISEC"}</strong> ·{" "}
                                {scanResult.delegate.allocatedCountry || "Delegate"}
                              </p>
                              <p className="text-zinc-500">{scanResult.delegate.institution || "Individual"}</p>
                              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
                                {scanResult.day} · {scanResult.action} RECORDED AT {scanResult.time}
                              </Badge>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="my-auto py-8 text-center text-zinc-500 text-xs font-mono">
                          Awaiting first entry scan...
                        </div>
                      )}

                      <div className="text-[10px] font-mono text-zinc-500 text-right">
                        Session Check-ins: {scanHistory.length}
                      </div>
                    </div>
                  </div>

                  {/* Scan Log History Table */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                      Recent Entry Audits ({scanHistory.length})
                    </h4>
                    <div className="rounded-xl border border-white/10 overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 bg-black text-zinc-400 font-mono text-[10px] uppercase">
                            <th className="px-4 py-2.5">Time</th>
                            <th className="px-4 py-2.5">ID / Code</th>
                            <th className="px-4 py-2.5">Delegate Name</th>
                            <th className="px-4 py-2.5">Committee &amp; Country</th>
                            <th className="px-4 py-2.5 text-right">Gate Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 font-mono">
                          {scanHistory.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-zinc-600 text-xs">
                                No scan history recorded in this session.
                              </td>
                            </tr>
                          ) : (
                            scanHistory.map((s) => (
                              <tr key={s.id} className="hover:bg-zinc-900/40">
                                <td className="px-4 py-2 text-zinc-400 text-[11px]">{s.time}</td>
                                <td className="px-4 py-2 text-white font-semibold">{s.code}</td>
                                <td className="px-4 py-2 font-sans font-medium text-zinc-200">
                                  {s.delegate?.fullName || "Walk-In"}
                                </td>
                                <td className="px-4 py-2 text-zinc-400 text-[11px]">
                                  {s.delegate?.allocatedCommittee || "—"} / {s.delegate?.allocatedCountry || "—"}
                                </td>
                                <td className="px-4 py-2 text-right">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-[9px] py-0",
                                      s.status === "VALID" ? "border-emerald-500/40 text-emerald-400" : "border-red-500/40 text-red-400"
                                    )}
                                  >
                                    {s.status}
                                  </Badge>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ===============================================================
              TAB: USERS (SITE ACCOUNTS & ROLES)
              =============================================================== */}
          {activeTab === "users" && (() => {
            const validUsers = siteUsers
              .filter((u) => {
                if (!u) return false;
                const email = (u.email || "").trim().toLowerCase();
                return email.includes("@") && !email.startsWith("@");
              })
              .filter((u) => {
                if (!userSearchQuery) return true;
                const q = userSearchQuery.toLowerCase();
                return (
                  (u.fullName || "").toLowerCase().includes(q) ||
                  (u.name || "").toLowerCase().includes(q) ||
                  (u.email || "").toLowerCase().includes(q) ||
                  (u.phone || "").toLowerCase().includes(q)
                );
              })
              .filter((u) => {
                if (userRoleFilter === "ALL") return true;
                const isAdmin = (u.role || "").toUpperCase() === "ADMIN";
                const linkedDel = registrations.find((r) => r.email?.toLowerCase() === u.email?.toLowerCase());
                if (userRoleFilter === "ADMINS") return isAdmin;
                if (userRoleFilter === "REGISTERED") return Boolean(linkedDel);
                if (userRoleFilter === "UNREGISTERED") return !linkedDel && !isAdmin;
                return true;
              });

            return (
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Firebase Auth Accounts ({validUsers.length})
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400 mt-0.5">
                        Strictly accounts authenticated in Firebase Auth (Google &amp; Email Sign-In)
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchAdminData(true)}
                        className="h-8 gap-1.5 text-xs border-white/15 cursor-pointer"
                      >
                        <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
                        Refresh Accounts
                      </Button>
                    </div>
                  </div>

                  {/* Search & Filter Bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                      <input
                        type="text"
                        placeholder="Search users by name, email, or phone..."
                        value={userSearchQuery}
                        onChange={(e) => setUserSearchQuery(e.target.value)}
                        className="h-8 pl-8 pr-3 w-full bg-zinc-900 border border-white/10 rounded-md text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {[
                        { key: "ALL", label: `All (${siteUsers.filter(u => u?.email?.includes("@")).length})` },
                        { key: "REGISTERED", label: "Registered" },
                        { key: "UNREGISTERED", label: "Browsing Only" },
                        { key: "ADMINS", label: "Admins" },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          onClick={() => setUserRoleFilter(tab.key)}
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors whitespace-nowrap cursor-pointer",
                            userRoleFilter === tab.key
                              ? "bg-white text-black font-semibold"
                              : "text-zinc-400 hover:text-white bg-zinc-900 border border-white/10"
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-y border-white/10 bg-zinc-950 text-zinc-400 font-mono text-[10px] uppercase">
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Email Address</th>
                          <th className="px-4 py-3">Registered Delegate Pass</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-3 py-3 text-right sticky right-0 z-10 bg-[#050505] border-l border-[#141414]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-sans">
                        {validUsers.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-zinc-500 text-xs font-mono">
                              No matching user accounts found.
                            </td>
                          </tr>
                        ) : (
                          validUsers.map((u, idx) => {
                            const linkedDel = registrations.find(
                              (r) => r.email?.toLowerCase() === u.email?.toLowerCase()
                            );
                            const isAdmin = (u.role || "").toUpperCase() === "ADMIN";

                            return (
                              <tr key={u.id || idx} className="hover:bg-zinc-900/40 transition-colors">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2.5">
                                    <Avatar className="h-8 w-8 border border-white/15">
                                      <AvatarImage src={u.avatarUrl || u.avatar} alt={u.fullName} />
                                      <AvatarFallback className="text-[10px] bg-zinc-800 text-white font-mono">
                                        {(u.fullName || u.email || "U").slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <span className="font-semibold text-white block">
                                        {u.fullName || u.name || "User"}
                                      </span>
                                      <span className="text-[10px] text-zinc-500 font-mono">
                                        {u.phone || "No phone linked"}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-4 py-3 font-mono text-zinc-300">
                                  {u.email}
                                </td>

                                <td className="px-4 py-3">
                                  {linkedDel ? (
                                    <div className="space-y-0.5">
                                      <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/40 text-emerald-400">
                                        {linkedDel.regId}
                                      </Badge>
                                      <span className="block text-[11px] text-zinc-400 truncate max-w-[150px]">
                                        {linkedDel.allocatedCommittee || "Pending"} · {linkedDel.paymentStatus}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-zinc-500 italic">No registration linked</span>
                                  )}
                                </td>

                                <td className="px-4 py-3">
                                  <Badge
                                    variant={isAdmin ? "default" : "secondary"}
                                    className={cn(
                                      "text-[10px] font-mono font-bold uppercase",
                                      isAdmin ? "bg-white text-black" : "bg-zinc-800 text-zinc-400 border border-white/10"
                                    )}
                                  >
                                    {u.role || "DELEGATE"}
                                  </Badge>
                                </td>

                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-
                                  1.5">
                                    {!isAdmin ? (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleUpdateUserRole(u.email, "ADMIN", u.id)}
                                        className="h-7 px-2 text-[10px] text-zinc-300 hover:text-white border-white/15 cursor-pointer"
                                      >
                                        Make Admin
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleUpdateUserRole(u.email, "DELEGATE", u.id)}
                                        className="h-7 px-2 text-[10px] text-zinc-500 hover:text-red-400 border-white/10 cursor-pointer"
                                      >
                                        Demote
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleDeleteUser(u.email, u.id, u.fullName || u.name)}
                                      className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                      title="Permanently purge user & all records"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </main>
      </SidebarInset>

      {/* =========================================================================
          MODAL: ADD MANUAL / WALK-IN DELEGATE
          ========================================================================= */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-tight">
                  Add Individual Delegate
                </h3>
                <p className="text-xs text-zinc-400">Manual Walk-In &amp; Secretariat Override</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="h-8 w-8 rounded-lg border border-white/15 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddDelegateSubmit} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Candidate full name"
                    value={addForm.fullName}
                    onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="delegate@gmail.com"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">WhatsApp Phone *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">School / Institution</label>
                  <input
                    type="text"
                    placeholder="Institution name"
                    value={addForm.institution}
                    onChange={(e) => setAddForm({ ...addForm, institution: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Allocated Committee</label>
                  <select
                    value={addForm.allocatedCommittee}
                    onChange={(e) => setAddForm({ ...addForm, allocatedCommittee: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  >
                    {COMMITTEES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Country / Portfolio</label>
                  <input
                    type="text"
                    placeholder="e.g. France, Delegate, IP"
                    value={addForm.allocatedCountry}
                    onChange={(e) => setAddForm({ ...addForm, allocatedCountry: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Payment Status</label>
                  <select
                    value={addForm.paymentStatus}
                    onChange={(e) => setAddForm({ ...addForm, paymentStatus: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  >
                    <option value="VERIFIED">VERIFIED (Activated Pass)</option>
                    <option value="PENDING">PENDING (Unverified)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Payment UTR / Txn ID</label>
                  <input
                    type="text"
                    placeholder="OFFLINE-CASH, UPI UTR..."
                    value={addForm.paymentUTR}
                    onChange={(e) => setAddForm({ ...addForm, paymentUTR: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-9 px-4 text-xs border-white/15 text-zinc-400 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-5 bg-white hover:bg-zinc-200 text-black font-semibold text-xs cursor-pointer"
                >
                  Create Delegate Record
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: EDIT DELEGATE DETAILS (COMPREHENSIVE)
          ========================================================================= */}
      {editingDelegate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setEditingDelegate(null)}
        >
          <div
            className="relative max-w-2xl max-h-[92vh] w-full rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl space-y-5 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-tight">
                  Edit Delegate Information
                </h3>
                <p className="text-xs text-zinc-400 font-mono">{editingDelegate.regId || editingDelegate.id}</p>
              </div>
              <button
                onClick={() => setEditingDelegate(null)}
                className="h-8 w-8 rounded-lg border border-white/15 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditDelegateSubmit} className="space-y-4 text-xs font-sans">
              {/* Personal Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editingDelegate.fullName || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, fullName: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Email</label>
                  <input
                    type="email"
                    value={editingDelegate.email || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, email: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editingDelegate.phone || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, phone: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Institution, Grade, DOB */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">School / Institution</label>
                  <input
                    type="text"
                    value={editingDelegate.institution || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, institution: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Grade / Class</label>
                  <input
                    type="text"
                    value={editingDelegate.grade || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, grade: e.target.value })}
                    placeholder="e.g. 11th"
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={editingDelegate.dob || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, dob: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Parent / Emergency Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Parent / Guardian Full Name</label>
                  <input
                    type="text"
                    value={editingDelegate.emergencyName || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, emergencyName: e.target.value, emergency_name: e.target.value })}
                    placeholder="Parent / Guardian Name"
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Parent / Emergency Phone</label>
                  <input
                    type="tel"
                    value={editingDelegate.emergencyPhone || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, emergencyPhone: e.target.value, emergency_phone: e.target.value })}
                    placeholder="10-digit parent number"
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Address & Transport */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={editingDelegate.address || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, address: e.target.value })}
                    placeholder="Full residential address"
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Transportation</label>
                  <select
                    value={editingDelegate.transport || "No"}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, transport: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  >
                    <option value="No">No (Self-arranged)</option>
                    <option value="Yes">Yes (Bus Route)</option>
                    <option value="Interested">Interested in Shuttle</option>
                  </select>
                </div>
              </div>

              {/* MUN Experience */}
              <div>
                <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Past MUN Experience & Background</label>
                <textarea
                  rows={2}
                  value={editingDelegate.experience || ""}
                  onChange={(e) => setEditingDelegate({ ...editingDelegate, experience: e.target.value })}
                  placeholder="Number of MUNs attended, awards won, background..."
                  className="w-full p-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-sans text-xs"
                />
              </div>

              {/* Committee Preferences */}
              <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold block">
                  Delegate Committee Preferences
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[9px] font-mono text-zinc-400 block mb-0.5 font-bold">CHOICE 1</label>
                    <input
                      type="text"
                      placeholder="Committee"
                      value={editingDelegate.pref1_committee || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref1_committee: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px] mb-1 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Country / Portfolio"
                      value={editingDelegate.pref1_country || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref1_country: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-zinc-400 block mb-0.5 font-bold">CHOICE 2</label>
                    <input
                      type="text"
                      placeholder="Committee"
                      value={editingDelegate.pref2_committee || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref2_committee: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px] mb-1 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Country / Portfolio"
                      value={editingDelegate.pref2_country || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref2_country: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-zinc-400 block mb-0.5 font-bold">CHOICE 3</label>
                    <input
                      type="text"
                      placeholder="Committee"
                      value={editingDelegate.pref3_committee || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref3_committee: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px] mb-1 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Country / Portfolio"
                      value={editingDelegate.pref3_country || ""}
                      onChange={(e) => setEditingDelegate({ ...editingDelegate, pref3_country: e.target.value })}
                      className="w-full h-7 px-2 rounded border border-white/15 bg-zinc-900 text-white text-[11px]"
                    />
                  </div>
                </div>
              </div>

              {/* Allotment & Payment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Allocated Committee</label>
                  <select
                    value={editingDelegate.allocatedCommittee || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, allocatedCommittee: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  >
                    <option value="">Unassigned</option>
                    {COMMITTEES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Allocated Country / Portfolio</label>
                  <input
                    type="text"
                    value={editingDelegate.allocatedCountry || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, allocatedCountry: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Amount Paid (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editingDelegate.registrationFee ?? editingDelegate.registration_fee ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingDelegate({
                        ...editingDelegate,
                        registrationFee: val === "" ? "" : Number(val),
                        registration_fee: val === "" ? "" : Number(val),
                      });
                    }}
                    placeholder="e.g. 2100"
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Payment Status</label>
                  <select
                    value={editingDelegate.paymentStatus || "PENDING"}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, paymentStatus: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  >
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Payment UTR</label>
                  <input
                    type="text"
                    value={editingDelegate.paymentUTR || ""}
                    onChange={(e) => setEditingDelegate({ ...editingDelegate, paymentUTR: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingDelegate(null)}
                  className="h-9 px-4 text-xs border-white/15 text-zinc-400 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-5 bg-white hover:bg-zinc-200 text-black font-semibold text-xs cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SLIDE-OVER INSPECTOR DRAWER: DELEGATE DOSSIER, INLINE ALLOTMENT & VERIFICATION
          ========================================================================= */}
      {viewingDossier && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          onClick={() => setViewingDossier(null)}
        >
          <div
            className="admin-drawer-transition relative h-full w-full max-w-xl border-l border-[#1f1f1f] bg-[#040404] p-5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-[#1a1a1a] pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-bold text-white tracking-tight">
                      {viewingDossier.fullName}
                    </h3>
                    {viewingDossier.paymentStatus === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400 font-mono">
                    <span>{viewingDossier.regId || viewingDossier.id}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="font-sans">{viewingDossier.institution || "Independent"} (Grade {viewingDossier.grade || "—"})</span>
                  </div>
                </div>
                <button
                  onClick={() => setViewingDossier(null)}
                  className="h-8 w-8 rounded-md border border-[#262626] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Integrated Inline Committee & Portfolio Allocation Bar */}
              {(() => {
                const isSocialsDossier =
                  String(viewingDossier.regId || "").toUpperCase().startsWith("RM-SOC-") ||
                  String(viewingDossier.regId || "").toUpperCase().startsWith("RM26-SOC-") ||
                  String(viewingDossier.pref1_committee || "").toUpperCase() === "SOCIALS PASS";
                const missingParent = !viewingDossier.emergencyName && !viewingDossier.emergencyPhone;
                const isGroup30 =
                  String(viewingDossier.transport || "").toLowerCase().includes("30+") ||
                  String(viewingDossier.transport || "").toLowerCase().includes("group");

                if (isSocialsDossier) {
                  return (
                    <>
                      {/* Socials Pass Status & Event Card */}
                      <div className="p-3.5 rounded-md border border-[#1f1f1f] bg-[#090909] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold block">
                            Socials Night Pass · ₹{Number(viewingDossier.registrationFee || 499).toLocaleString("en-IN")}
                          </span>
                          <span className="text-xs text-zinc-300 block mt-0.5">
                            Northfield International School · Live Band, Stalls &amp; Networking
                          </span>
                        </div>
                        {viewingDossier.paymentStatus !== "VERIFIED" ? (
                          <Button
                            size="sm"
                            onClick={async () => {
                              await handleVerifyPayment(viewingDossier.regId, viewingDossier.email, "VERIFIED");
                              setSocialsPasses((prev) =>
                                prev.map((x) => (x.regId === viewingDossier.regId ? { ...x, paymentStatus: "VERIFIED" } : x))
                              );
                              setViewingDossier((prev) => (prev ? { ...prev, paymentStatus: "VERIFIED" } : null));
                            }}
                            className="h-8 px-3 bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer"
                          >
                            Verify Pass
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            Pass Verified
                          </span>
                        )}
                      </div>

                      {missingParent && (
                        <div className="px-3.5 py-2.5 rounded-md border border-red-500/35 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                          <span>Parent / Guardian details were not submitted for this attendee.</span>
                        </div>
                      )}

                      {/* Attendee & Parent Contact Grid */}
                      <div className="grid grid-cols-2 gap-px bg-[#1a1a1a] border border-[#1a1a1a] rounded-md overflow-hidden text-xs">
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Attendee Email</span>
                          <span className="font-mono text-zinc-200 block truncate mt-0.5">{viewingDossier.email || "—"}</span>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Attendee WhatsApp</span>
                          <a
                            href={`https://wa.me/91${String(viewingDossier.phone || "").replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-white hover:underline block mt-0.5"
                          >
                            +91 {viewingDossier.phone || "—"}
                          </a>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent / Guardian Name</span>
                          <span className={`font-medium block mt-0.5 ${viewingDossier.emergencyName ? "text-zinc-200" : "text-red-400 font-mono"}`}>
                            {viewingDossier.emergencyName || "Missing"}
                          </span>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent / Emergency Phone</span>
                          {viewingDossier.emergencyPhone ? (
                            <a
                              href={`https://wa.me/91${String(viewingDossier.emergencyPhone || "").replace(/[^0-9]/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono text-white hover:underline block mt-0.5"
                            >
                              +91 {viewingDossier.emergencyPhone}
                            </a>
                          ) : (
                            <span className="font-mono text-red-400 block mt-0.5">Missing</span>
                          )}
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Date of Birth</span>
                          <span className="font-mono text-zinc-200 block mt-0.5">{viewingDossier.dob || "Not specified"}</span>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Transport / Group</span>
                          <span className={`font-medium block mt-0.5 ${isGroup30 ? "text-emerald-400" : "text-zinc-200"}`}>
                            {isGroup30 ? "30+ Group Transport Requested" : "Individual (Self Commute)"}
                          </span>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Pass Fee to Verify</span>
                          <span className="font-mono text-white font-bold block mt-0.5">
                            ₹{Number(viewingDossier.registrationFee || 499).toLocaleString("en-IN")} (Socials Pass)
                          </span>
                        </div>
                        <div className="bg-[#050505] p-3">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">Referral Code Used</span>
                          <span className="font-mono text-emerald-400 font-semibold block mt-0.5">
                            {viewingDossier.referral && viewingDossier.referral !== "NONE" ? viewingDossier.referral : "None (Direct Organic)"}
                          </span>
                        </div>
                      </div>
                    </>
                  );
                }

                return (
                  <>
              {/* Quick Inline Allotment Bar */}
              <div className="p-3.5 rounded-md border border-[#1f1f1f] bg-[#090909] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Quick Committee &amp; Portfolio Allotment
                  </span>
                  {viewingDossier.allocatedCommittee && (
                    <span className="text-[10px] font-mono text-emerald-400">
                      Assigned: {viewingDossier.allocatedCommittee} ({viewingDossier.allocatedCountry || "Delegate"})
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    value={viewingDossier._draftComm || viewingDossier.allocatedCommittee || viewingDossier.pref1_committee || "DISEC"}
                    onChange={(e) => setViewingDossier({ ...viewingDossier, _draftComm: e.target.value })}
                    className="sm:col-span-4 h-8 px-2 rounded border border-[#262626] bg-black text-xs text-white font-mono focus:outline-none"
                  >
                    {COMMITTEES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Country / Portfolio (e.g. France)"
                    value={
                      viewingDossier._draftCountry !== undefined
                        ? viewingDossier._draftCountry
                        : viewingDossier.allocatedCountry || (viewingDossier.pref1_country || "").split("/")[0]?.trim() || ""
                    }
                    onChange={(e) => setViewingDossier({ ...viewingDossier, _draftCountry: e.target.value })}
                    className="sm:col-span-5 h-8 px-2.5 rounded border border-[#262626] bg-black text-xs text-white focus:outline-none"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      const comm = viewingDossier._draftComm || viewingDossier.allocatedCommittee || viewingDossier.pref1_committee || "DISEC";
                      const port =
                        viewingDossier._draftCountry !== undefined
                          ? viewingDossier._draftCountry
                          : viewingDossier.allocatedCountry || (viewingDossier.pref1_country || "").split("/")[0]?.trim() || "Delegate";
                      handleUpdateAllocation(
                        viewingDossier.regId || viewingDossier.id,
                        comm,
                        port,
                        viewingDossier.email || "",
                        viewingDossier.fullName || viewingDossier.name || "",
                        viewingDossier.id || ""
                      );
                      setViewingDossier((prev) =>
                        prev ? { ...prev, allocatedCommittee: comm, allocatedCountry: port } : null
                      );
                    }}
                    className="sm:col-span-3 h-8 bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer"
                  >
                    Save Allotment
                  </Button>
                </div>
              </div>

              {missingParent && (
                <div className="px-3.5 py-2.5 rounded-md border border-red-500/35 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>Parent / Guardian details are missing for this delegate.</span>
                </div>
              )}

              {/* Delegate & Parent Emergency Contact Grid */}
              <div className="grid grid-cols-2 gap-px bg-[#1a1a1a] border border-[#1a1a1a] rounded-md overflow-hidden text-xs">
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Delegate Email</span>
                  <span className="font-mono text-zinc-200 block truncate mt-0.5">{viewingDossier.email || "—"}</span>
                </div>
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Delegate WhatsApp</span>
                  <a
                    href={`https://wa.me/91${String(viewingDossier.phone || "").replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-white hover:underline block mt-0.5"
                  >
                    +91 {viewingDossier.phone || "—"}
                  </a>
                </div>
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent / Guardian Name</span>
                  <span className={`font-medium block mt-0.5 ${viewingDossier.emergencyName ? "text-zinc-200" : "text-red-400 font-mono"}`}>
                    {viewingDossier.emergencyName || "Missing"}
                  </span>
                </div>
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent / Emergency Phone</span>
                  {viewingDossier.emergencyPhone ? (
                    <a
                      href={`https://wa.me/91${String(viewingDossier.emergencyPhone || "").replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-white hover:underline block mt-0.5"
                    >
                      +91 {viewingDossier.emergencyPhone}
                    </a>
                  ) : (
                    <span className="font-mono text-red-400 block mt-0.5">Missing</span>
                  )}
                </div>
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Date of Birth</span>
                  <span className="font-mono text-zinc-200 block mt-0.5">{viewingDossier.dob || "Not specified"}</span>
                </div>
                <div className="bg-[#050505] p-3">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Transportation</span>
                  <span className="text-zinc-200 font-medium block mt-0.5">
                    {viewingDossier.transport && viewingDossier.transport !== "No" ? `Bus Opted (${viewingDossier.transport})` : "Self Commute (No)"}
                  </span>
                </div>
                {(() => {
                  const baseFee = Number(siteSettings.delegateFee || 2670);
                  const isLumenDoc =
                    String(viewingDossier.regId || "").toUpperCase().startsWith("RM-LMN-") ||
                    String(viewingDossier.paymentUTR || "").toUpperCase() === "LUMEN-ACQUIRED" ||
                    String(viewingDossier.referral || "").toUpperCase() === "LUMEN-MUN";
                  const codeStr = String(viewingDossier.referral || viewingDossier.referralCode || "").trim().toUpperCase();
                  const activeCode = codeStr && codeStr !== "NONE" && codeStr !== "N/A" && codeStr !== "LUMEN-MUN" ? codeStr : "";
                  const matched = activeCode
                    ? (Array.isArray(siteSettings.referralCodes) ? siteSettings.referralCodes : []).find(
                        (c) => String(c.code || "").trim().toUpperCase() === activeCode
                      )
                    : null;
                  const disc = isLumenDoc
                    ? 0
                    : matched
                    ? Math.max(0, Number(matched.discountAmount ?? (matched.finalFee !== undefined ? baseFee - Number(matched.finalFee) : 0)))
                    : viewingDossier.registrationFee && Number(viewingDossier.registrationFee) < baseFee
                    ? Math.max(0, baseFee - Number(viewingDossier.registrationFee))
                    : 0;
                  const expected = isLumenDoc
                    ? 0
                    : matched
                    ? Math.max(0, baseFee - disc)
                    : viewingDossier.registrationFee
                    ? Number(viewingDossier.registrationFee)
                    : baseFee;

                  return (
                    <>
                      <div className="bg-[#050505] p-3">
                        <span className="text-[10px] font-mono text-zinc-500 uppercase block">Expected Fee to Verify</span>
                        <span className="font-mono text-white font-bold block mt-0.5">
                          {isLumenDoc
                            ? "Lumen Transfer Pass"
                            : `₹${expected.toLocaleString("en-IN")}${disc > 0 ? ` (₹${disc} OFF)` : ` (Base ₹${baseFee.toLocaleString("en-IN")})`}`}
                        </span>
                      </div>
                      <div className="bg-[#050505] p-3">
                        <span className="text-[10px] font-mono text-zinc-500 uppercase block">Referral Code Used</span>
                        <span className="font-mono text-emerald-400 font-semibold block mt-0.5">
                          {activeCode
                            ? `${activeCode}${matched?.ownerName ? ` (${matched.ownerName})` : activeCode.startsWith("RES-") ? " (+400 RES each)" : ""}`
                            : "None (Direct Organic)"}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Committee Preferences (1 · 2 · 3) */}
              <div className="p-3.5 rounded-md border border-[#1a1a1a] bg-[#070707] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Submitted Committee Preferences
                  </span>
                  {viewingDossier.preferencesLocked && (
                    <span className="text-[10px] font-mono text-zinc-500">1/1 Edit Used</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="p-2.5 rounded border border-[#1f1f1f] bg-black">
                      <span className="text-[9px] font-mono text-zinc-500 block mb-0.5">CHOICE {n}</span>
                      <span className="text-xs font-semibold text-white block">{viewingDossier[`pref${n}_committee`] || "—"}</span>
                      <span className="text-[11px] text-zinc-400 block mt-0.5">{viewingDossier[`pref${n}_country`] || "General"}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Address & MUN Experience */}
              <div className="grid grid-cols-1 gap-3 text-xs">
                <div className="p-3 rounded-md border border-[#1a1a1a] bg-[#070707]">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-0.5">Residential Address</span>
                  <span className="text-zinc-300 block leading-relaxed">{viewingDossier.address || "No residential address provided."}</span>
                </div>
                <div className="p-3 rounded-md border border-[#1a1a1a] bg-[#070707]">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-0.5">MUN Experience</span>
                  <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {viewingDossier.experience || "First-time delegate."}
                  </p>
                </div>
              </div>
                  </>
                );
              })()}

              {/* Payment Reference + AI Screenshot OCR & Pricing Audit */}
              <div className="p-3.5 rounded-md border border-[#1a1a1a] bg-[#070707] space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Payment UTR</span>
                    <span className="font-mono text-white font-semibold">{viewingDossier.paymentUTR || "OFFLINE"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={auditBusy}
                      onClick={async () => {
                        setAuditBusy(true);
                        setAuditResult(null);
                        try {
                          const res = await fetch("/api/admin/", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "AUDIT_PAYMENT_SCREENSHOT",
                              email: viewingDossier.email || "",
                              regId: viewingDossier.regId || "",
                              screenshotUrl: viewingDossier.paymentScreenshotURL || "",
                              paymentUTR: viewingDossier.paymentUTR || "",
                              referral: viewingDossier.referral || "",
                              recordedFee: viewingDossier.registrationFee || 0,
                              submittedAt: viewingDossier.timestamp || viewingDossier.createdAt || "",
                            }),
                          });
                          const j = await res.json();
                          if (res.ok && j.status === "success") {
                            setAuditResult(j);
                          } else {
                            notify(j.message || "Audit failed.", "error");
                          }
                        } catch (e) {
                          notify(e.message || "Audit error.", "error");
                        } finally {
                          setAuditBusy(false);
                        }
                      }}
                      className="h-7 text-xs border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      {auditBusy ? "Scanning..." : "Scan & Audit"}
                    </Button>
                    {viewingDossier.paymentScreenshotURL && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openScreenshotLightbox(viewingDossier.paymentScreenshotURL, viewingDossier)}
                        className="h-7 text-xs border-[#262626] text-zinc-200 cursor-pointer"
                      >
                        <Eye className="h-3 w-3 mr-1" /> View Proof
                      </Button>
                    )}
                  </div>
                </div>

                {auditResult && (
                  <div
                    className={`rounded-md border p-3 space-y-2 ${
                      auditResult.verdict === "UNDERPAID"
                        ? "border-red-500/40 bg-red-500/10"
                        : auditResult.verdict === "OVERPAID"
                        ? "border-sky-500/40 bg-sky-500/10"
                        : "border-emerald-500/40 bg-emerald-500/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold uppercase text-white">
                        {auditResult.verdict === "MATCH"
                          ? "✓ Amount Matches Window"
                          : auditResult.verdict === "OVERPAID"
                          ? `▲ Overpaid by ₹${Math.abs(auditResult.diff)}`
                          : `▼ Underpaid by ₹${Math.abs(auditResult.diff)}`}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {auditResult.screenshotSha256 ? `SHA256: ${auditResult.screenshotSha256} (${auditResult.screenshotKb} KB)` : "Deterministic Audit"}
                      </span>
                    </div>
                    {Array.isArray(auditResult.duplicateUtrMatches) && auditResult.duplicateUtrMatches.length > 0 && (
                      <div className="px-2.5 py-1.5 rounded bg-red-500/20 border border-red-500/40 text-red-200 font-mono text-[10px]">
                        ⚠ DUPLICATE UTR DETECTED ON: {auditResult.duplicateUtrMatches.join(", ")}
                      </div>
                    )}
                    {Array.isArray(auditResult.duplicateShotMatches) && auditResult.duplicateShotMatches.length > 0 && (
                      <div className="px-2.5 py-1.5 rounded bg-red-500/20 border border-red-500/40 text-red-200 font-mono text-[10px]">
                        ⚠ DUPLICATE SCREENSHOT DETECTED ON: {auditResult.duplicateShotMatches.join(", ")}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-zinc-500 block">Paid / Detected</span>
                        <strong className="text-white font-mono">₹{Number(auditResult.detectedAmount || 0).toLocaleString("en-IN")}</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Expected ({auditResult.pricing?.windowLabel})</span>
                        <strong className="text-white font-mono">₹{Number(auditResult.pricing?.expectedFee || 0).toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="col-span-2 text-zinc-300">
                        <span className="text-zinc-500">Referral: </span>
                        {auditResult.pricing?.referralNote}
                      </div>
                      {auditResult.ocr?.paymentDateTimeDisplay && (
                        <div className="col-span-2 text-zinc-300 font-mono text-[10px]">
                          Screenshot Time: {auditResult.ocr.paymentDateTimeDisplay}
                          {auditResult.ocr.payeeName ? ` · Payee: ${auditResult.ocr.payeeName}` : ""}
                        </div>
                      )}
                      {auditResult.utrMatch === false && (
                        <div className="col-span-2 text-amber-300 font-mono text-[10px]">
                          ⚠ UTR Mismatch — Screenshot shows: {auditResult.ocr?.utr}
                        </div>
                      )}
                    </div>
                    {auditResult.ocrMode === "gemini_vision" && (
                      <div className="pt-1 flex justify-end">
                        <Button
                          size="sm"
                          onClick={async () => {
                            const res = await fetch("/api/admin/", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "APPLY_AUDIT_CORRECTION",
                                email: viewingDossier.email,
                                regId: viewingDossier.regId,
                                registrationFee: auditResult.detectedAmount,
                                paymentUTR: auditResult.ocr?.utr || viewingDossier.paymentUTR,
                              }),
                            });
                            if (res.ok) {
                              setViewingDossier((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      registrationFee: auditResult.detectedAmount,
                                      paymentUTR: auditResult.ocr?.utr || prev.paymentUTR,
                                    }
                                  : null
                              );
                              notify("Updated delegate fee & UTR from screenshot!");
                            }
                          }}
                          className="h-7 bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Apply Detected Amount &amp; UTR
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Sticky Drawer Actions */}
            <div className="flex items-center justify-between pt-4 mt-5 border-t border-[#1a1a1a] flex-wrap gap-2">
              <div className="flex items-center gap-2">
                {viewingDossier.paymentStatus !== "VERIFIED" ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      handleVerifyPayment(viewingDossier.regId, viewingDossier.email, "VERIFIED");
                      setViewingDossier((prev) => (prev ? { ...prev, paymentStatus: "VERIFIED" } : null));
                    }}
                    className="h-8 px-3 text-xs bg-white text-black hover:bg-zinc-200 font-semibold cursor-pointer"
                  >
                    Verify Payment &amp; Send Pass
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      handleVerifyPayment(viewingDossier.regId, viewingDossier.email, "FAILED");
                      setViewingDossier((prev) => (prev ? { ...prev, paymentStatus: "FAILED" } : null));
                    }}
                    className="h-8 px-3 text-xs border-[#262626] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Mark Pending
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="h-8 px-2.5 text-xs border-[#262626] text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Printer className="h-3 w-3 mr-1" /> Print
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingDelegate(viewingDossier);
                    setViewingDossier(null);
                  }}
                  className="h-8 px-3 text-xs border-[#262626] text-white hover:bg-white/5 cursor-pointer"
                >
                  <Edit3 className="h-3 w-3 mr-1" /> Edit Fields
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          OFFICIAL PRINTABLE SECRETARIAT DELEGATE DOSSIER / DESK SLIP (PRINT ONLY)
          ========================================================================= */}
      {viewingDossier && (
        <div className="print-only w-full max-w-3xl mx-auto p-8 bg-white text-zinc-950 font-sans border-2 border-zinc-900 rounded-xl my-4">
          <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-4 mb-4">
            <div className="flex items-center gap-3">
              <img
                src="https://resolvemun.in/images/Logo.svg"
                alt="Resolve MUN Emblem"
                className="w-12 h-12 object-contain"
              />
              <div>
                <h1 className="text-lg font-black uppercase tracking-tight text-zinc-900 font-serif">
                  RESOLVE MUN 2.0 • SECRETARIAT REGISTRATION DOSSIER
                </h1>
                <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-600">
                  Entrance Verification &amp; Credential Issuance Slip
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-0.5 bg-zinc-900 text-white text-[10px] font-mono font-bold uppercase rounded">
                REG ID: {viewingDossier.regId || viewingDossier.id}
              </span>
              <p className="text-[10px] font-mono text-zinc-500 mt-1">
                Status: {viewingDossier.paymentStatus || "PENDING"}
              </p>
            </div>
          </div>

          {/* Delegate Info */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-lg border border-zinc-200 bg-zinc-50 mb-4 text-xs">
            <div>
              <span className="text-[9px] font-mono uppercase text-zinc-500 block">Full Name</span>
              <p className="font-bold text-sm text-zinc-900">{viewingDossier.fullName}</p>
              <p className="text-zinc-600 mt-0.5">{viewingDossier.institution || "Independent"} · Grade {viewingDossier.grade || "N/A"}</p>
              <p className="text-zinc-500 text-[11px] mt-1 font-mono">DOB: {viewingDossier.dob || "N/A"}</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-mono uppercase text-zinc-500 block">Contact Credentials</span>
              <p className="font-mono text-zinc-800">{viewingDossier.email || "—"}</p>
              <p className="font-mono text-zinc-800 mt-0.5">+91 {viewingDossier.phone || "—"}</p>
              <p className="text-[11px] text-zinc-600 mt-1">Transport: {viewingDossier.transport || "No"}</p>
            </div>
          </div>

          {/* Address & Logistics */}
          <div className="p-3 border border-zinc-200 rounded-lg mb-4 text-xs">
            <span className="text-[9px] font-mono uppercase text-zinc-500 block mb-0.5">Residential Address</span>
            <p className="text-zinc-800">{viewingDossier.address || "No address provided."}</p>
          </div>

          {/* MUN Experience */}
          <div className="p-3 border border-zinc-200 rounded-lg mb-4 text-xs">
            <span className="text-[9px] font-mono uppercase text-zinc-500 block mb-0.5">Past MUN Experience &amp; Background</span>
            <p className="text-zinc-800 whitespace-pre-wrap">{viewingDossier.experience || "First-time delegate."}</p>
          </div>

          {/* Preferences vs Allocation */}
          <div className="grid grid-cols-2 gap-4 p-3 border border-zinc-200 rounded-lg mb-4 text-xs">
            <div>
              <span className="text-[9px] font-mono uppercase text-zinc-500 block mb-1">Committee Preferences</span>
              <p className="text-[11px] font-mono text-zinc-700">1. {viewingDossier.pref1_committee || "—"} ({viewingDossier.pref1_country || "—"})</p>
              <p className="text-[11px] font-mono text-zinc-700">2. {viewingDossier.pref2_committee || "—"} ({viewingDossier.pref2_country || "—"})</p>
              <p className="text-[11px] font-mono text-zinc-700">3. {viewingDossier.pref3_committee || "—"} ({viewingDossier.pref3_country || "—"})</p>
            </div>
            <div>
              <span className="text-[9px] font-mono uppercase text-zinc-500 block mb-1">Final Confirmed Allocation</span>
              <p className="font-bold text-sm text-zinc-900 font-mono">{viewingDossier.allocatedCommittee || "Awaiting Allotment"}</p>
              <p className="text-xs text-zinc-700 mt-0.5">{viewingDossier.allocatedCountry || "General Delegate"}</p>
            </div>
          </div>

          {/* Check-In Stations */}
          <div className="border border-zinc-300 rounded-lg p-3 mb-4 text-xs">
            <span className="text-[9px] font-mono uppercase text-zinc-500 block mb-2">Registration Desk Check-In Tracker</span>
            <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
              <div className="border border-zinc-300 p-2 rounded">
                <span className="block font-bold">DAY 1</span>
                <span className="block text-zinc-500 mt-1">[ &nbsp; &nbsp; ] Initial Check</span>
              </div>
              <div className="border border-zinc-300 p-2 rounded">
                <span className="block font-bold">DAY 2</span>
                <span className="block text-zinc-500 mt-1">[ &nbsp; &nbsp; ] Committee Check</span>
              </div>
              <div className="border border-zinc-300 p-2 rounded">
                <span className="block font-bold">DAY 3</span>
                <span className="block text-zinc-500 mt-1">[ &nbsp; &nbsp; ] Plenary &amp; Kit</span>
              </div>
            </div>
          </div>

          {/* Verification & Officer Sign-off */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-300 text-[10px] font-mono">
            <div>
              <p className="text-zinc-500">UTR / Ref: {viewingDossier.paymentUTR || "OFFLINE"}</p>
              <p className="text-zinc-500">Payment Status: {viewingDossier.paymentStatus || "PENDING"}</p>
            </div>
            <div className="text-right">
              <p className="border-b border-zinc-400 w-44 mb-1"></p>
              <p className="text-zinc-600 uppercase">Secretariat Desk Officer Signature</p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: QUICK ALLOT COMMITTEE & PORTFOLIO
          ========================================================================= */}
      {allottingDelegate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setAllottingDelegate(null)}
        >
          <div
            className="relative max-w-xl w-full max-h-[90dvh] overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-tight">
                  Portfolio Allotment
                </h3>
                <p className="text-xs text-zinc-400">{allottingDelegate.fullName} ({allottingDelegate.regId})</p>
              </div>
              <button
                onClick={() => setAllottingDelegate(null)}
                className="h-8 w-8 rounded-lg border border-white/15 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Submitted Preferences Reference */}
            {(allottingDelegate.pref1_committee || allottingDelegate.pref2_committee || allottingDelegate.pref3_committee) && (
              <div className="rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-[11px] text-zinc-400 space-y-0.5">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">Submitted Preferences</span>
                {[1, 2, 3].map((n) => {
                  const c = allottingDelegate[`pref${n}_committee`];
                  const p = allottingDelegate[`pref${n}_country`];
                  if (!c) return null;
                  return (
                    <div key={n} className="truncate">
                      <span className="text-zinc-500">{n}.</span>{" "}
                      <strong className="text-zinc-200">{c}</strong>
                      {p ? <span className="text-zinc-400"> · {p}</span> : null}
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleQuickAllotSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Committee</label>
                <select
                  value={allotForm.committee}
                  onChange={(e) => {
                    setAllotForm({ ...allotForm, committee: e.target.value });
                    setAllotMatrixSearch("");
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none font-mono"
                >
                  {COMMITTEES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Portfolio / Country Assignment</label>
                <input
                  type="text"
                  required
                  placeholder="Type or click an open portfolio below..."
                  value={allotForm.country}
                  onChange={(e) => setAllotForm({ ...allotForm, country: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-white/15 bg-zinc-900 text-white focus:outline-none"
                />
              </div>

              {/* Live Allocation Matrix Picker for Selected Committee */}
              {(() => {
                const commInfo = liveMatrix?.committees?.[allotForm.committee];
                const allPorts = commInfo?.portfolios || [];
                const q = allotMatrixSearch.trim().toLowerCase();
                const shown = q ? allPorts.filter((p) => p.name.toLowerCase().includes(q)) : allPorts;
                return (
                  <div className="rounded-xl border border-white/10 bg-[#050507] overflow-hidden">
                    <div className="px-3 py-2 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <span className="text-zinc-300">
                          Open: <strong className="text-white">{commInfo?.available ?? "—"}</strong>
                        </span>
                        <span className="text-emerald-400">
                          Taken: <strong>{commInfo?.taken ?? "—"}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={allotMatrixSearch}
                          onChange={(e) => setAllotMatrixSearch(e.target.value)}
                          placeholder="Filter matrix..."
                          className="h-7 w-36 px-2.5 rounded-md border border-white/10 bg-black text-[11px] text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/30"
                        />
                        <button
                          type="button"
                          onClick={refreshLiveMatrix}
                          disabled={liveMatrixLoading}
                          title="Refresh live matrix"
                          className="h-7 px-2 rounded-md border border-white/10 text-zinc-400 hover:text-white text-[10px] font-mono cursor-pointer disabled:opacity-40"
                        >
                          {liveMatrixLoading ? "..." : "Sync"}
                        </button>
                      </div>
                    </div>

                    <div className="max-h-44 overflow-y-auto">
                      {liveMatrixLoading && !commInfo ? (
                        <div className="py-6 text-center text-[11px] text-zinc-500">Loading live {allotForm.committee} matrix...</div>
                      ) : allPorts.length === 0 ? (
                        <div className="py-5 text-center text-[11px] text-zinc-500">
                          No matrix rows yet for {allotForm.committee} — type any portfolio above.
                        </div>
                      ) : shown.length === 0 ? (
                        <div className="py-5 text-center text-[11px] text-zinc-500">No portfolios match &ldquo;{allotMatrixSearch}&rdquo;.</div>
                      ) : (
                        <div className="grid grid-cols-2 gap-px bg-white/[0.06]">
                          {shown.map((p, idx) => {
                            const isSelected = String(allotForm.country || "").trim().toLowerCase() === p.name.toLowerCase();
                            return (
                              <button
                                key={`${p.name}-${idx}`}
                                type="button"
                                onClick={() => setAllotForm((prev) => ({ ...prev, country: p.name }))}
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 text-left text-[11px] transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-white text-black font-semibold"
                                    : p.taken
                                    ? "bg-[#06130d] text-emerald-300/90 hover:bg-[#0a2217]"
                                    : "bg-[#050507] text-zinc-200 hover:bg-white/[0.06]"
                                }`}
                              >
                                <span className="truncate" title={p.name}>{p.name}</span>
                                <span
                                  className={`shrink-0 w-1.5 h-1.5 rounded-full ${
                                    isSelected
                                      ? "bg-black"
                                      : p.taken
                                      ? "bg-emerald-400"
                                      : "bg-zinc-700"
                                  }`}
                                  title={p.taken ? "Already taken" : "Open"}
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="sendEmailCheckbox"
                  checked={allotForm.sendEmail}
                  onChange={(e) => setAllotForm({ ...allotForm, sendEmail: e.target.checked })}
                  className="rounded border-white/20 bg-zinc-900"
                />
                <label htmlFor="sendEmailCheckbox" className="text-xs text-zinc-300">
                  Dispatch official allotment communiqué to delegate email
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                {allottingDelegate.allocatedCommittee ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleClearAllocation(allottingDelegate.regId || allottingDelegate.id, allottingDelegate.fullName || allottingDelegate.name, allottingDelegate.email, allottingDelegate.id)}
                    className="h-9 px-3 text-xs border-red-500/30 text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remove Allocation
                  </Button>
                ) : <div />}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAllottingDelegate(null)}
                    className="h-9 px-4 text-xs border-white/15 text-zinc-400 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="h-9 px-5 bg-white hover:bg-zinc-200 text-black font-semibold text-xs cursor-pointer"
                  >
                    Confirm Allotment
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          IN-SITE PAYMENT SCREENSHOT LIGHTBOX VIEWER WITH ZOOM & 1-CLICK APPROVAL
          ========================================================================= */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => {
            setViewingImage(null);
            setViewingDelegate(null);
          }}
        >
          <div
            className="relative max-w-3xl max-h-[92vh] w-full rounded-2xl border border-white/20 bg-zinc-950 p-4 overflow-hidden flex flex-col items-center gap-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Controls */}
            <div className="w-full flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider font-sans">
                  {viewingDelegate?.roleType ? `${viewingDelegate.roleType} Candidate CV / Portfolio` : "Payment Receipt Lightbox"}
                </span>
                {viewingDelegate && (
                  <Badge variant="outline" className="text-[10px] font-mono border-white/20 text-zinc-300">
                    {viewingDelegate.roleType
                      ? `${viewingDelegate.appId || viewingDelegate.id || "Candidate"} · ${viewingDelegate.fullName || viewingDelegate.name || ""}`
                      : `${viewingDelegate.regId} · UTR: ${viewingDelegate.paymentUTR || "None"}`}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {getDriveFileId(viewingImage) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLightboxMode((m) => (m === "image" ? "preview" : "image"))}
                    className="h-7 text-[10px] px-2 border-white/15 text-zinc-300 hover:text-white"
                  >
                    {lightboxMode === "image" ? "Drive Preview / PDF" : "Image View"}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageZoom((z) => Math.max(0.5, z - 0.25))}
                  className="h-8 w-8 text-zinc-400 hover:text-white"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageZoom((z) => Math.min(3, z + 0.25))}
                  className="h-8 w-8 text-zinc-400 hover:text-white"
                  title="Zoom In"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setImageRotation((r) => (r + 90) % 360)}
                  className="h-8 w-8 text-zinc-400 hover:text-white"
                  title="Rotate Image"
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
                <button
                  onClick={() => {
                    setViewingImage(null);
                    setViewingDelegate(null);
                  }}
                  className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer ml-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Image / Preview Canvas */}
            <div className="w-full flex-1 min-h-[380px] max-h-[62vh] overflow-auto flex items-center justify-center bg-black/70 rounded-xl p-2 border border-white/10">
              {lightboxMode === "preview" || imageLoadError ? (
                <iframe
                  src={getDrivePreviewUrl(viewingImage)}
                  className="w-full h-[58vh] rounded-lg border-0 bg-zinc-900"
                  title="Payment Proof Document"
                  allow="autoplay"
                />
              ) : (
                <img
                  src={getDirectImageUrl(viewingImage)}
                  alt="Payment Screenshot Proof"
                  onError={() => {
                    // Fall back to Drive preview iframe if thumbnail fails
                    setImageLoadError(true);
                  }}
                  style={{
                    transform: `scale(${imageZoom}) rotate(${imageRotation}deg)`,
                    transition: "transform 0.15s ease-out",
                  }}
                  className="max-h-[58vh] max-w-full object-contain rounded"
                />
              )}
            </div>

            {/* Quick Actions Footer */}
            <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-white/10">
              <div className="flex items-center gap-3">
                <a
                  href={viewingImage}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-cyan-300 hover:text-white underline inline-flex items-center gap-1 font-mono"
                >
                  Open Original Document <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(viewingImage);
                    notify("Document link copied to clipboard");
                  }}
                  className="text-xs text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="h-3 w-3" /> Copy Link
                </button>
              </div>

              {viewingDelegate && (
                <div className="flex items-center gap-2">
                  {viewingDelegate.roleType ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          handleUpdateApplicantStatus(viewingDelegate, "Rejected");
                          setViewingImage(null);
                        }}
                        className="h-8 px-3 text-xs text-red-400 border-red-500/30 hover:bg-red-950/40 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4 mr-1.5" />
                        Reject Application
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          handleUpdateApplicantStatus(viewingDelegate, "Accepted");
                          setViewingImage(null);
                        }}
                        className="h-8 px-4 text-xs bg-emerald-500 hover:bg-emerald-400 text-black font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1.5" />
                        Accept Candidate
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          handleVerifyPayment(viewingDelegate.regId, viewingDelegate.email, "FAILED");
                          setViewingImage(null);
                        }}
                        className="h-8 px-3 text-xs text-red-400 border-red-500/30 hover:bg-red-950/40 cursor-pointer"
                      >
                        Reject Payment
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          handleVerifyPayment(viewingDelegate.regId, viewingDelegate.email, "VERIFIED");
                          setViewingImage(null);
                        }}
                        className="h-8 px-4 text-xs bg-emerald-500 hover:bg-emerald-400 text-black font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1.5" />
                        Approve &amp; Activate Pass
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: INSPECT ABANDONED DRAFT LEAD (ALL RAW TYPED INPUTS)
          ========================================================================= */}
      {viewingDraftLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setViewingDraftLead(null)}
        >
          <div
            className="relative max-w-xl w-full rounded-2xl border border-white/20 bg-zinc-950 p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white uppercase tracking-tight">
                    Candidate Form Telemetry &amp; Draft
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-mono border-cyan-500/40 text-cyan-400">
                    {viewingDraftLead.formType || "Individual Delegate"}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400 font-mono mt-0.5 tabular-nums">
                  Captured at: {formatDisplayDate(viewingDraftLead.timestamp)}
                  {viewingDraftLead.lastContactedAt ? ` · Last Contacted: ${formatDisplayDate(viewingDraftLead.lastContactedAt)}` : ""}
                </p>
              </div>
              <button
                onClick={() => setViewingDraftLead(null)}
                className="h-8 w-8 rounded-lg border border-white/15 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Candidate Identity Card */}
            <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-lg font-bold text-white">
                    {viewingDraftLead.fullName || viewingDraftLead.name || "Prospective Candidate"}
                  </h4>
                  <p className="text-xs text-zinc-400">
                    {viewingDraftLead.institution || "Individual"} {viewingDraftLead.grade ? `· Grade ${viewingDraftLead.grade}` : ""}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono border-white/20 text-zinc-300">
                  {viewingDraftLead.lastStep || viewingDraftLead.step || "Step 1"}
                </Badge>
              </div>

              {/* Contact Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs font-mono">
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase">Email</span>
                  {viewingDraftLead.email ? (
                    <a href={`mailto:${viewingDraftLead.email}`} className="text-zinc-200 hover:underline">
                      {viewingDraftLead.email}
                    </a>
                  ) : (
                    <span className="text-zinc-500 italic">Not entered</span>
                  )}
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase">Phone</span>
                  {viewingDraftLead.phone ? (
                    <div className="flex items-center gap-2">
                      <a href={`tel:${viewingDraftLead.phone}`} className="text-zinc-200 hover:underline">
                        {viewingDraftLead.phone}
                      </a>
                      <a
                        href={`https://wa.me/91${viewingDraftLead.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                          `Hi ${viewingDraftLead.fullName || viewingDraftLead.name || "Delegate"}! We noticed you began your Resolve MUN 2.0 registration for ${viewingDraftLead.preferences || "our committees"
                          }. Would you like assistance completing your allotment?`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-emerald-400 font-bold hover:underline"
                      >
                        [WhatsApp]
                      </a>
                    </div>
                  ) : (
                    <span className="text-zinc-500 italic">Not entered</span>
                  )}
                </div>
              </div>
            </div>

            {/* Committee Preferences & Stated Intent */}
            <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-2 text-xs">
              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider block font-semibold">
                Committee &amp; Portfolio Selections
              </span>
              <p className="text-sm font-semibold text-white font-mono">
                {viewingDraftLead.preferences || "No committee preferences chosen yet"}
              </p>
            </div>

            {/* Detailed Form Fields Captured */}
            {viewingDraftLead.draftData && Object.keys(viewingDraftLead.draftData).length > 0 && (
              <div className="p-4 rounded-xl border border-white/10 bg-black/60 space-y-3">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider block font-semibold">
                  All Raw Fields Captured In Progress ({Object.keys(viewingDraftLead.draftData).length} fields)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {Object.entries(viewingDraftLead.draftData).map(([k, v]) => {
                    if (k.startsWith("_") || !v) return null;
                    return (
                      <div key={k} className="p-2 rounded border border-white/5 bg-zinc-900/40">
                        <span className="text-[10px] font-mono text-zinc-500 block truncate">{k}</span>
                        <span className="text-white font-sans text-xs block truncate">{String(v)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewingDraftLead(null)}
                className="h-9 px-4 text-xs border-white/15 text-zinc-400 cursor-pointer"
              >
                Close Inspector
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    setAddForm({
                      fullName: viewingDraftLead.fullName || viewingDraftLead.name || "",
                      email: viewingDraftLead.email || "",
                      phone: viewingDraftLead.phone || "",
                      institution: viewingDraftLead.institution || "Individual",
                      grade: viewingDraftLead.grade || "11",
                      dob: "",
                      allocatedCommittee: (viewingDraftLead.preferences || "DISEC").split(" · ")[0] || "DISEC",
                      allocatedCountry: "",
                      paymentStatus: "VERIFIED",
                      paymentUTR: "PROMOTED-LEAD",
                    });
                    setViewingDraftLead(null);
                    setIsAddModalOpen(true);
                  }}
                  className="h-9 px-4 bg-white hover:bg-zinc-200 text-black font-semibold text-xs cursor-pointer gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Convert to Official Delegate</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: TEAM APPLICATION & CV INSPECTOR (FULL ANSWERS + EMBEDDED CV)
          ========================================================================= */}
      {selectedTeamApp && selectedTeamApp.roleType === "OC" && (() => {
        const oc = selectedTeamApp;
        const ocProof = oc.proofUrl || oc.paymentScreenshotUrl || oc.payment_screenshot_url || oc.paymentScreenshotURL || "";
        const ocPlan = oc.feePlan || oc.feeTier || oc.paymentTier || oc.payment_tier || "Not Specified";
        const ocUtr = oc.utr || oc.paymentUtr || oc.paymentUTR || oc.payment_utr || "—";
        const isApproved = oc.status === "Approved" || oc.status === "Accepted";
        const isRejected = oc.status === "Rejected" || oc.status === "Declined";
        const missingParent = !oc.emergencyName && !oc.emergencyPhone;
        const tl = String(ocPlan || "").toLowerCase();
        const ocTransport =
          !tl.includes("later") &&
          !tl.includes("excluded") &&
          !tl.includes("no transport") &&
          !tl.includes("basic") &&
          (tl.includes("1,500") || tl.includes("1500"))
            ? oc.transportNeeded || oc.transport || "Yes"
            : "No";
        const isPdfProof = typeof ocProof === "string" && ocProof.toLowerCase().includes(".pdf");

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm"
            onClick={() => setSelectedTeamApp(null)}
          >
            <div
              className="relative max-w-2xl w-full max-h-[92vh] overflow-y-auto rounded-lg border border-[#262626] bg-black p-5 sm:p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-[#1a1a1a]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-white tracking-tight">
                      {oc.fullName || oc.name || "OC Member"}
                    </h3>
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Approved
                      </span>
                    ) : isRejected ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-[10px] font-mono text-red-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-400" /> Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono text-amber-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> {oc.status || "Pending"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono mt-1 flex-wrap">
                    <span>{oc.appId || oc.id || "OC"}</span>
                    <span>·</span>
                    <span className="font-sans">
                      {oc.school || oc.institution || oc.schoolCollege || "Independent"}
                      {oc.grade ? ` (Grade ${oc.grade})` : ""}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTeamApp(null)}
                  className="h-7 w-7 rounded border border-[#262626] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-4 mt-4">
                {missingParent && (
                  <div className="px-3.5 py-2.5 rounded-md border border-red-500/35 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>Parent / Guardian details are missing for this OC member.</span>
                  </div>
                )}

                {/* Details Grid (Matches Delegates Full-View Panel) */}
                <div className="grid grid-cols-2 gap-px bg-[#1a1a1a] border border-[#1a1a1a] rounded-md overflow-hidden text-xs">
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Email</span>
                    <span className="font-mono text-zinc-200 block truncate mt-0.5">{oc.email || "—"}</span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">WhatsApp</span>
                    {oc.phone ? (
                      <a
                        href={`https://wa.me/91${String(oc.phone).replace(/[^0-9]/g, "").slice(-10)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-emerald-400 hover:underline block mt-0.5"
                      >
                        +91 {String(oc.phone).replace(/\D/g, "").slice(-10)}
                      </a>
                    ) : (
                      <span className="text-zinc-500 block mt-0.5">—</span>
                    )}
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent / Guardian Name</span>
                    <span className={`font-medium block mt-0.5 ${oc.emergencyName ? "text-zinc-200" : "text-red-400 font-mono"}`}>
                      {oc.emergencyName || "Missing"}
                    </span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Parent Phone</span>
                    {oc.emergencyPhone ? (
                      <a
                        href={`https://wa.me/91${String(oc.emergencyPhone).replace(/[^0-9]/g, "").slice(-10)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-emerald-400 hover:underline block mt-0.5"
                      >
                        {oc.emergencyPhone}
                      </a>
                    ) : (
                      <span className="text-red-400 font-mono block mt-0.5">Missing</span>
                    )}
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Department</span>
                    <span className="text-white font-semibold block mt-0.5">
                      {oc.allocatedDepartment || oc.department || oc.department1 || "Organizing Committee"}
                    </span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Bus Transport</span>
                    <span className={`font-semibold block mt-0.5 ${ocTransport === "Yes" ? "text-emerald-400" : "text-zinc-400"}`}>
                      {ocTransport}
                    </span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">OC Plan</span>
                    <span className="text-white font-medium block mt-0.5">{ocPlan}</span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Date of Birth</span>
                    <span className="font-mono text-zinc-200 block mt-0.5">{oc.dob || "—"}</span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Instagram</span>
                    <span className="font-mono text-zinc-300 block mt-0.5">{oc.instagram || "—"}</span>
                  </div>
                  <div className="bg-[#050505] p-3">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Referral Code &amp; Earnings</span>
                    <span className="font-mono text-emerald-400 font-semibold block mt-0.5">
                      {Array.isArray(oc.ocCodes) && oc.ocCodes.length > 0
                        ? `${oc.ocCodes.map((c) => c.code).join(", ")} · ₹${(oc.cashEarned || 0).toLocaleString("en-IN")}`
                        : "No code yet"}
                    </span>
                  </div>
                </div>

                {/* Address */}
                <div className="p-3 rounded-md border border-[#1a1a1a] bg-[#070707] text-xs">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-0.5">Home Address</span>
                  <span className="text-zinc-300 block leading-relaxed">
                    {oc.residentialAddress || oc.address || "No address provided."}
                  </span>
                </div>

                {/* Payment Reference + Lightbox Proof Preview (Matches Delegates) */}
                <div className="p-3.5 rounded-md border border-[#1a1a1a] bg-[#070707] space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block">Payment UTR</span>
                      <span className="font-mono text-white font-semibold">{ocUtr}</span>
                    </div>
                    {ocProof ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          openScreenshotLightbox(ocProof, {
                            fullName: oc.fullName || oc.name || "OC Member",
                            email: oc.email || "",
                            regId: oc.appId || oc.id || "OC",
                            paymentUTR: ocUtr,
                            paymentScreenshotURL: ocProof,
                          })
                        }
                        className="h-7 text-xs border-[#262626] text-zinc-200 hover:text-white cursor-pointer"
                      >
                        <Eye className="h-3 w-3 mr-1" /> View Payment Proof
                      </Button>
                    ) : (
                      <span className="text-[11px] font-mono text-red-400">No screenshot uploaded</span>
                    )}
                  </div>

                  {ocProof && !isPdfProof && (
                    <button
                      type="button"
                      onClick={() =>
                        openScreenshotLightbox(ocProof, {
                          fullName: oc.fullName || oc.name || "OC Member",
                          email: oc.email || "",
                          regId: oc.appId || oc.id || "OC",
                          paymentUTR: ocUtr,
                          paymentScreenshotURL: ocProof,
                        })
                      }
                      className="block w-full rounded-md overflow-hidden border border-[#242428] bg-black cursor-pointer group"
                      title="Click to open full lightbox"
                    >
                      <img
                        src={ocProof}
                        alt="OC Payment Screenshot"
                        className="w-full max-h-64 object-contain bg-black group-hover:opacity-90 transition-opacity"
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-4 mt-5 border-t border-[#1a1a1a] flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  {!isApproved && (
                    <Button
                      size="sm"
                      onClick={() => handleUpdateApplicantStatus(oc, "Approved")}
                      className="h-8 bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer"
                    >
                      Approve OC
                    </Button>
                  )}
                  {!isRejected && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateApplicantStatus(oc, "Rejected")}
                      className="h-8 border-[#262626] text-zinc-300 hover:text-red-400 hover:border-red-500/40 text-xs cursor-pointer"
                    >
                      Reject
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDeleteApplicant(oc)}
                  className="h-8 border-red-500/30 text-red-400 hover:bg-red-950/30 text-xs cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        );
      })()}

      {selectedTeamApp && selectedTeamApp.roleType !== "OC" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setSelectedTeamApp(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl border border-white/20 bg-zinc-950 p-5 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with identity & close */}
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    {selectedTeamApp.fullName || selectedTeamApp.name || "Candidate"}
                  </h3>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-mono",
                      selectedTeamApp.roleType === "EB"
                        ? "border-amber-500/40 text-amber-300 bg-amber-500/10"
                        : selectedTeamApp.roleType === "OC"
                          ? "border-cyan-500/40 text-cyan-300 bg-cyan-500/10"
                          : "border-purple-500/40 text-purple-300 bg-purple-500/10"
                    )}
                  >
                    {selectedTeamApp.roleType === "OC"
                      ? "Organizing Committee (OC)"
                      : selectedTeamApp.roleType === "EB"
                        ? "Executive Board (EB)"
                        : "Secretariat"}
                  </Badge>
                  <Badge
                    variant={selectedTeamApp.status === "Accepted" ? "default" : "secondary"}
                    className={cn(
                      "text-[10px] font-mono",
                      selectedTeamApp.status === "Accepted"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                        : selectedTeamApp.status === "Rejected"
                          ? "bg-red-500/20 text-red-300 border-red-500/30"
                          : "bg-white/10 text-zinc-300"
                    )}
                  >
                    {selectedTeamApp.status || "Under Review"}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400 font-mono">
                  Application ID: <span className="text-zinc-200">{selectedTeamApp.appId || selectedTeamApp.id || "APP-PENDING"}</span>
                  {selectedTeamApp.timestamp && ` · Applied: ${formatDisplayDate(selectedTeamApp.timestamp)}`}
                </p>
              </div>

              <button
                onClick={() => setSelectedTeamApp(null)}
                className="h-8 w-8 rounded-lg border border-white/15 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Status Bar & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-white/10 bg-zinc-900/40">
              <span className="text-xs text-zinc-400 font-mono">
                Update Status &amp; Dispatch Notifications:
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUpdateApplicantStatus(selectedTeamApp, "Under Review")}
                  className={cn(
                    "h-8 text-xs cursor-pointer",
                    selectedTeamApp.status === "Under Review" ? "border-amber-500 text-amber-300" : "border-white/10 text-zinc-400"
                  )}
                >
                  Mark Under Review
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUpdateApplicantStatus(selectedTeamApp, "Rejected")}
                  className={cn(
                    "h-8 text-xs cursor-pointer border-red-500/30 text-red-400 hover:bg-red-950/30",
                    selectedTeamApp.status === "Rejected" && "bg-red-500/20"
                  )}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleUpdateApplicantStatus(selectedTeamApp, "Accepted")}
                  className="h-8 text-xs bg-emerald-500 hover:bg-emerald-400 text-black font-bold cursor-pointer gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Accept &amp; Send Offer</span>
                </Button>
              </div>
            </div>

            {/* Grid with Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Personal & Contact Information */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-3">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">
                    Contact &amp; Demographics
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-white/5">
                      <span className="text-zinc-500 font-mono">Email:</span>
                      <a href={`mailto:${selectedTeamApp.email}`} className="text-cyan-400 hover:underline font-mono">
                        {selectedTeamApp.email || "N/A"}
                      </a>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-white/5">
                      <span className="text-zinc-500 font-mono">Phone:</span>
                      {selectedTeamApp.phone ? (
                        <div className="flex items-center gap-2">
                          <a href={`tel:${selectedTeamApp.phone}`} className="text-zinc-200 hover:underline font-mono">
                            {selectedTeamApp.phone}
                          </a>
                          <a
                            href={`https://wa.me/91${String(selectedTeamApp.phone).replace(/\D/g, "").slice(-10)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-emerald-400 hover:underline font-mono"
                          >
                            WhatsApp ↗
                          </a>
                        </div>
                      ) : (
                        <span className="text-zinc-500 italic">N/A</span>
                      )}
                    </div>
                    {(selectedTeamApp.institution || selectedTeamApp.schoolCollege || selectedTeamApp.school) && (
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-zinc-500 font-mono">Institution:</span>
                        <span className="text-zinc-200 font-semibold">{selectedTeamApp.institution || selectedTeamApp.schoolCollege || selectedTeamApp.school}</span>
                      </div>
                    )}
                    {selectedTeamApp.grade && (
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-zinc-500 font-mono">Grade/Year:</span>
                        <span className="text-zinc-200">{selectedTeamApp.grade}</span>
                      </div>
                    )}
                    {selectedTeamApp.dob && (
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-zinc-500 font-mono">DOB:</span>
                        <span className="text-zinc-200">{selectedTeamApp.dob}</span>
                      </div>
                    )}
                    {selectedTeamApp.instagram && (
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-zinc-500 font-mono">Instagram:</span>
                        <a
                          href={`https://instagram.com/${String(selectedTeamApp.instagram).replace("@", "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-pink-400 hover:underline font-mono"
                        >
                          @{String(selectedTeamApp.instagram).replace("@", "")}
                        </a>
                      </div>
                    )}
                    {(selectedTeamApp.residentialAddress || selectedTeamApp.address) && (
                      <div className="py-1 border-b border-white/5">
                        <span className="text-zinc-500 font-mono block mb-0.5">Address:</span>
                        <span className="text-zinc-300">{selectedTeamApp.residentialAddress || selectedTeamApp.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Preferences / Role applied for */}
                <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-2">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">
                    Application Role &amp; Preferences
                  </h4>
                  {selectedTeamApp.roleType === "EB" ? (
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-zinc-500 font-mono block text-[10px]">Applied Position:</span>
                        <span className="font-bold text-white">{selectedTeamApp.position || selectedTeamApp.role_preference || "Executive Board Member"}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5">
                        <div>
                          <span className="text-zinc-500 font-mono block text-[10px]">Pref 1:</span>
                          <span className="font-semibold text-emerald-400">{selectedTeamApp.prefCommittee1 || (selectedTeamApp.committees ? selectedTeamApp.committees.split(" & ")[0] : "None")}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 font-mono block text-[10px]">Pref 2:</span>
                          <span className="font-semibold text-zinc-300">{selectedTeamApp.prefCommittee2 || (selectedTeamApp.committees ? selectedTeamApp.committees.split(" & ")[1] : "None")}</span>
                        </div>
                      </div>
                      {selectedTeamApp.munCount && (
                        <div className="pt-1 border-t border-white/5">
                          <span className="text-zinc-500 font-mono text-[10px]">Total MUNs Chaired/Attended: </span>
                          <span className="font-mono font-bold text-amber-300">{selectedTeamApp.munCount}</span>
                        </div>
                      )}
                    </div>
                  ) : selectedTeamApp.roleType === "SEC" ? (
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-zinc-500 font-mono block text-[10px]">Secretariat Position Applied:</span>
                        <span className="font-bold text-white text-sm">{selectedTeamApp.position || "Secretariat"}</span>
                      </div>
                      {selectedTeamApp.dailyCommitment && (
                        <div className="pt-1 border-t border-white/5">
                          <span className="text-zinc-500 font-mono block text-[10px]">Daily Commitment:</span>
                          <span className="font-semibold text-cyan-300">{selectedTeamApp.dailyCommitment}</span>
                        </div>
                      )}
                      {selectedTeamApp.contribution && (
                        <div className="pt-1 border-t border-white/5">
                          <span className="text-zinc-500 font-mono block text-[10px]">Specific Role Contribution:</span>
                          <p className="text-zinc-300 whitespace-pre-line text-[11px] leading-relaxed mt-0.5">{selectedTeamApp.contribution}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-zinc-500 font-mono block text-[10px]">Allotted Department:</span>
                        <span className="font-semibold text-white">
                          {selectedTeamApp.allocatedDepartment || selectedTeamApp.department1 || selectedTeamApp.department || "Organizing Committee"}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500 font-mono block text-[10px]">Selected OC Plan:</span>
                        <span className="font-semibold text-white">
                          {selectedTeamApp.feePlan || selectedTeamApp.feeTier || selectedTeamApp.paymentTier || selectedTeamApp.payment_tier || "Not Specified"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5">
                        <div>
                          <span className="text-zinc-500 font-mono block text-[10px]">Payment UTR:</span>
                          <span className="font-mono text-emerald-400">
                            {selectedTeamApp.utr || selectedTeamApp.paymentUtr || selectedTeamApp.paymentUTR || selectedTeamApp.payment_utr || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-zinc-500 font-mono block text-[10px]">Transport:</span>
                          <span className="text-zinc-200">
                            {(() => {
                              const tl = String(selectedTeamApp.paymentTier || selectedTeamApp.payment_tier || selectedTeamApp.feeTier || "").toLowerCase();
                              const isOcApp = selectedTeamApp._type === "OC" || Boolean(selectedTeamApp.paymentTier || selectedTeamApp.payment_tier);
                              if (isOcApp) {
                                const eligible =
                                  !tl.includes("later") &&
                                  !tl.includes("excluded") &&
                                  !tl.includes("no transport") &&
                                  !tl.includes("basic") &&
                                  (tl.includes("1,500") || tl.includes("1500"));
                                return eligible ? (selectedTeamApp.transportNeeded || selectedTeamApp.transport || "Yes") : "No";
                              }
                              return selectedTeamApp.transportNeeded || selectedTeamApp.transport || "No";
                            })()}
                          </span>
                        </div>
                      </div>
                      {(selectedTeamApp.emergencyName || selectedTeamApp.emergencyPhone || selectedTeamApp.additionalInfo || selectedTeamApp.additional_info) && (
                        <div className="pt-1 border-t border-white/5">
                          <span className="text-zinc-500 font-mono block text-[10px]">Parent / Emergency Info:</span>
                          <span className="text-zinc-200">
                            {selectedTeamApp.emergencyName
                              ? `${selectedTeamApp.emergencyName} (${selectedTeamApp.emergencyPhone || "—"})`
                              : selectedTeamApp.additionalInfo || selectedTeamApp.additional_info}
                          </span>
                        </div>
                      )}
                      {Array.isArray(selectedTeamApp.ocCodes) && selectedTeamApp.ocCodes.length > 0 && (
                        <div className="pt-1 border-t border-white/5">
                          <span className="text-zinc-500 font-mono block text-[10px]">OC Referral Codes &amp; Cash:</span>
                          <span className="font-mono font-semibold text-white">
                            {selectedTeamApp.ocCodes.map((c) => c.code).join(", ")}
                          </span>
                          <span className="text-emerald-400 font-mono ml-2">
                            (₹{(selectedTeamApp.cashEarned || 0).toLocaleString("en-IN")} verified)
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Statement / Payment Proof Preview */}
              <div className="space-y-4">
                {selectedTeamApp.roleType !== "OC" && (
                <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-2">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">
                    Statement &amp; Experience
                  </h4>
                  <div className="text-xs space-y-3 max-h-48 overflow-y-auto pr-1">
                    {(selectedTeamApp.munExperience || selectedTeamApp.previousExperience || selectedTeamApp.previousExperiences || selectedTeamApp.experience) && (
                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 block">Past Experience:</span>
                        <p className="text-zinc-300 whitespace-pre-line leading-relaxed">
                          {selectedTeamApp.munExperience || selectedTeamApp.previousExperience || selectedTeamApp.previousExperiences || selectedTeamApp.experience}
                        </p>
                      </div>
                    )}
                    {(selectedTeamApp.executiveSummary || selectedTeamApp.whyJoin || selectedTeamApp.why || selectedTeamApp.sop) && (
                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 block">Statement of Purpose / Why Join:</span>
                        <p className="text-zinc-300 whitespace-pre-line leading-relaxed">
                          {selectedTeamApp.executiveSummary || selectedTeamApp.whyJoin || selectedTeamApp.why || selectedTeamApp.sop}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                )}

                {/* Document / Payment Proof Section */}
                <div className="p-4 rounded-xl border border-white/10 bg-zinc-900/60 space-y-3">
                  {(() => {
                    const candidateDocUrl = selectedTeamApp.proofUrl || selectedTeamApp.paymentScreenshotUrl || selectedTeamApp.payment_screenshot_url || selectedTeamApp.paymentScreenshotURL || selectedTeamApp.cvUrl || selectedTeamApp.cv_url || selectedTeamApp.resumeUrl || selectedTeamApp.resume_url || selectedTeamApp.drive_url || "";
                    const candidatePortfolioUrl = selectedTeamApp.portfolioUrl || selectedTeamApp.portfolio_url || "";
                    const activeDoc = candidateDocUrl || candidatePortfolioUrl;

                    return (
                      <>
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">
                            {selectedTeamApp.roleType === "OC"
                              ? "OC Payment Screenshot / Proof"
                              : "Curriculum Vitae (CV) & Portfolio"}
                          </h4>
                          {activeDoc && (
                            <div className="flex items-center gap-2">
                              <a
                                href={activeDoc}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-white text-black font-semibold text-[11px] hover:bg-zinc-200 transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                <span>Open Full Document</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </div>

                        {activeDoc ? (
                          <div className="space-y-2">
                            <div className="relative w-full h-80 sm:h-96 rounded-lg border border-white/15 overflow-hidden bg-black/60 shadow-inner">
                              <iframe
                                src={getDrivePreviewUrl(activeDoc)}
                                className="w-full h-full border-0"
                                title="Candidate Document"
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 pt-1">
                              <span className="truncate max-w-[200px] text-zinc-500">
                                {candidateDocUrl ? "CV / Resume" : "Portfolio Document"}
                              </span>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openScreenshotLightbox(activeDoc, selectedTeamApp)}
                                  className="h-6 text-[10px] text-cyan-300 hover:text-white hover:bg-white/10 p-1"
                                >
                                  <Maximize2 className="h-3 w-3 mr-1" />
                                  View in Lightbox
                                </Button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="py-8 text-center border border-dashed border-white/10 rounded-lg">
                            <FileText className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                            <p className="text-xs text-zinc-400 font-mono">No CV document attached</p>
                            <p className="text-[10px] text-zinc-600 mt-0.5">Applicant did not upload a CV file</p>
                          </div>
                        )}

                        {candidatePortfolioUrl && candidatePortfolioUrl !== activeDoc && (
                          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                            <span className="text-xs font-mono text-zinc-400">Additional Portfolio Link:</span>
                            <a
                              href={candidatePortfolioUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-mono text-cyan-400 hover:underline flex items-center gap-1"
                            >
                              <span>View Portfolio</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Footer with email link & delete option */}
            <div className="flex items-center justify-between pt-4 border-t border-white/10 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedTeamApp(null)}
                  className="h-9 px-4 text-xs border-white/15 text-zinc-400 cursor-pointer"
                >
                  Close Inspector
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteApplicant(selectedTeamApp)}
                  className="h-9 px-3 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Application</span>
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCrmEmailTo(selectedTeamApp.email);
                  setCrmSubject(`Resolve MUN 2.0 — ${selectedTeamApp.roleType} Application Follow-Up`);
                  setCrmMessageBody(`Dear ${selectedTeamApp.fullName || selectedTeamApp.name || "Candidate"},\n\nWe have reviewed your application for Resolve MUN 2.0.\n\nWarm regards,\nResolve MUN 2.0 Secretariat`);
                  setCrmRecipientMode("SINGLE");
                  setSelectedTeamApp(null);
                  setActiveTab("crm");
                }}
                className="h-9 px-4 text-xs border-white/15 text-white hover:bg-white/10 cursor-pointer gap-1.5"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Message Applicant in CRM</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </SidebarProvider>
  );
}
