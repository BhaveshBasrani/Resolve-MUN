"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BASE_MEMBERS,
  KNOWN_MEMBER_EMAILS,
  matchOverrideForMember,
  matchReferralForMember,
} from "@/components/SecretariatSection";
import { Printer, Check, Search, ArrowLeft, Plus, X } from "lucide-react";

const TONE_HEX = ["#818cf8", "#38bdf8", "#34d399", "#f59e0b", "#fb7185"];

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function random(seed) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barcode(seed) {
  const next = random(seed ^ 0x9e3779b9);
  let x = 0;
  let d = "";
  while (x < 92) {
    const w = 1 + Math.floor(next() * 3);
    d += `M${x} 0h${w}v20h-${w}z`;
    x += w + 1 + Math.floor(next() * 2.2);
  }
  return { d, width: x };
}

function Silhouette() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="w-full h-full text-zinc-600">
      <circle cx="20" cy="15" r="7" fill="currentColor" />
      <path d="M6 38c1.5-8 7-12 14-12s12.5 4 14 12z" fill="currentColor" />
    </svg>
  );
}

function CardBand({ toneColor, tall }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-0 top-0 block"
      style={{
        height: tall ? "5.2em" : "2.5em",
        color: toneColor,
        background: `repeating-linear-gradient(135deg, transparent 0 0.42em, rgba(255,255,255,0.12) 0.42em 0.54em), linear-gradient(180deg, color-mix(in oklab, ${toneColor} 78%, white), ${toneColor} 68%, color-mix(in oklab, ${toneColor} 82%, black))`,
      }}
    >
      <span className="absolute inset-x-0 bottom-0 h-[1px] bg-white/25" />
    </span>
  );
}

function CardHole({ visible }) {
  if (!visible) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute left-1/2 block -translate-x-1/2 rounded-full"
      style={{
        top: "0.75em",
        height: "0.56em",
        width: "2.8em",
        backgroundColor: "#000000",
        boxShadow:
          "inset 0 0.09em 0.2em rgba(0,0,0,0.7), 0 0.05em 0 rgba(255,255,255,0.32)",
      }}
    />
  );
}

function SecretariatIdCard({ item, face = "front", showHole = true, printExact = false }) {
  const toneColor = TONE_HEX[((item.tone || 1) - 1) % TONE_HEX.length] || TONE_HEX[0];
  const seed = useMemo(() => hash(`${item.id}:${item.name}`), [item.id, item.name]);
  const bars = useMemo(() => barcode(seed), [seed]);
  const digits = String(seed % 1000000000).padStart(9, "0");
  const [imgFailed, setImgFailed] = useState(false);

  const qrTargetUrl = item.qrUrl || "https://resolvemun.in/register/delegate";
  const qrImageSrc = `https://quickchart.io/qr?size=360&text=${encodeURIComponent(
    qrTargetUrl
  )}&ecLevel=M&margin=0&dark=ffffff&light=00000000`;

  // Exact 3.65in × 5.45in physical dimensions in print (15em × 22.4em), and exact 1:1 cqi scaling on screen
  const cardStyle = printExact
    ? {
        width: "3.65in",
        height: "5.45in",
        fontSize: "0.24333in",
        backgroundColor: "#0b0b0f",
      }
    : {
        width: "100%",
        aspectRatio: "3.65 / 5.45",
        fontSize: "6.6667cqi",
        backgroundColor: "#0b0b0f",
      };

  const isHighCommand = /founder|secretary general|director general|chargé|advisor|chief/i.test(
    String(item.role || "")
  );
  const accessLevel = isHighCommand ? "ALL ACCESS · EXEC" : "SECRETARIAT";

  if (face === "back") {
    return (
      <div
        className="id-card-frame relative flex flex-col overflow-hidden border border-[#27272c] bg-[#0b0b0f] text-white select-none"
        style={{
          ...cardStyle,
          borderRadius: printExact ? "0in" : "0.85em",
        }}
      >
        <CardBand toneColor={toneColor} />
        <CardHole visible={showHole} />

        {/* Subtle watermark emblem */}
        <img
          src="/images/Logo.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-[-1.4em] top-[4.5em] w-[8.5em] h-[8.5em] object-contain opacity-[0.045]"
        />

        <div className="relative z-10 flex flex-1 flex-col px-[0.95em] pt-[3.15em] pb-[0.9em]">
          {/* Header identity */}
          <div className="flex items-start justify-between gap-[0.6em] pb-[0.75em] border-b border-white/10">
            <div className="min-w-0">
              <div className="text-[1.08em] font-bold leading-tight tracking-tight text-white">
                {item.name}
              </div>
              <div
                className="text-[0.74em] font-semibold leading-snug mt-[0.16em]"
                style={{ color: toneColor }}
              >
                {item.role}
              </div>
            </div>
            <img
              src="/images/Logo.png"
              alt="Resolve MUN"
              className="w-[2.05em] h-[2.05em] shrink-0 object-contain opacity-90"
            />
          </div>

          {/* Bio panel */}
          <div className="mt-[0.85em] rounded-[0.55em] border border-white/[0.08] bg-white/[0.025] p-[0.75em]">
            <span className="block font-mono text-[0.46em] uppercase tracking-[0.2em] text-zinc-500 mb-[0.35em]">
              Profile
            </span>
            <p className="m-0 text-[0.71em] leading-[1.52] text-zinc-200 line-clamp-6">
              {item.bio || `${item.role} at Resolve MUN 2.0, Hyderabad.`}
            </p>
          </div>

          {/* Venue & Official Notice */}
          <div className="mt-[0.75em] grid grid-cols-2 gap-[0.55em] text-[0.58em] font-mono">
            <div className="rounded-[0.55em] border border-white/[0.08] bg-black/40 px-[0.7em] py-[0.55em]">
              <span className="block text-[0.76em] uppercase tracking-[0.16em] text-zinc-500">
                Venue
              </span>
              <span className="mt-[0.2em] block text-zinc-200 font-semibold leading-tight">
                Northfield Int&apos;l School
              </span>
            </div>
            <div className="rounded-[0.55em] border border-white/[0.08] bg-black/40 px-[0.7em] py-[0.55em]">
              <span className="block text-[0.76em] uppercase tracking-[0.16em] text-zinc-500">
                Dates
              </span>
              <span className="mt-[0.2em] block text-zinc-200 font-semibold leading-tight">
                26–27 Dec 2026
              </span>
            </div>
          </div>

          {/* Bottom QR + Referral */}
          <div className="mt-auto pt-[0.85em] border-t border-dashed border-[#27272c] flex items-end justify-between gap-[0.75em]">
            <div className="min-w-0">
              <span className="block font-mono text-[0.5em] uppercase tracking-[0.18em] text-zinc-500">
                Scan to Register
              </span>
              {item.referralCode ? (
                <span className="mt-[0.22em] block truncate font-mono text-[0.78em] font-bold tracking-wider text-white">
                  {item.referralCode}
                </span>
              ) : (
                <span className="mt-[0.22em] block truncate font-mono text-[0.72em] font-semibold tracking-wider text-zinc-200">
                  resolvemun.in
                </span>
              )}
              <span className="mt-[0.35em] block font-mono text-[0.46em] uppercase tracking-[0.14em] text-zinc-500">
                ID · {digits}
              </span>
              <span className="mt-[0.15em] block font-mono text-[0.44em] uppercase tracking-[0.14em] text-zinc-600">
                Official Property · Resolve MUN
              </span>
            </div>

            <div className="shrink-0 size-[4.1em] rounded-[0.45em] border border-white/15 bg-black/70 p-[0.28em]">
              <img
                src={qrImageSrc}
                alt={`QR for ${item.name}`}
                className="block w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="id-card-frame relative flex flex-col items-center overflow-hidden border border-[#27272c] bg-[#0b0b0f] px-[0.9em] pb-[0.8em] text-white select-none"
      style={{
        ...cardStyle,
        borderRadius: printExact ? "0in" : "0.85em",
      }}
    >
      <CardBand toneColor={toneColor} tall />
      <CardHole visible={showHole} />

      {/* Top subtle corner conference stamp on the colored band */}
      <div className="pointer-events-none absolute inset-x-[0.85em] top-[0.68em] z-10 flex items-center justify-between">
        <span className="font-mono text-[0.48em] font-bold uppercase tracking-[0.18em] text-black/75">
          RM 2.0
        </span>
        <span className="font-mono text-[0.48em] font-bold uppercase tracking-[0.18em] text-black/75">
          2026
        </span>
      </div>

      {/* Subtle ambient glow behind portrait */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[6.2em] -translate-x-1/2 w-[10em] h-[6em] rounded-full opacity-[0.12] blur-[1.4em]"
        style={{ backgroundColor: toneColor }}
      />

      {/* Portrait */}
      <div
        className="relative z-10 mt-[2.05em] block size-[6.35em] shrink-0 rounded-full bg-[#0b0b0f] p-[0.24em]"
        style={{
          boxShadow: `0 0.25em 0.9em rgba(0,0,0,0.75), 0 0 0 0.08em ${toneColor}`,
        }}
      >
        <div className="relative block w-full h-full overflow-hidden rounded-full bg-zinc-900">
          <Silhouette />
          {!imgFailed && item.image && (
            <img
              src={item.image}
              alt={item.name}
              onError={() => setImgFailed(true)}
              className="absolute inset-0 block w-full h-full object-cover object-top"
            />
          )}
        </div>
      </div>

      {/* Name, Role & Official Credential Badge */}
      <div className="relative z-10 mt-[0.72em] w-full text-center px-[0.2em]">
        <div className="text-[1.18em] font-bold leading-[1.12] tracking-tight text-white line-clamp-2">
          {item.name}
        </div>
        <div
          className="mt-[0.25em] truncate text-[0.82em] font-semibold leading-snug"
          style={{ color: toneColor }}
        >
          {item.role}
        </div>
        <div className="mt-[0.52em] inline-flex items-center gap-[0.38em] rounded-full border border-white/15 bg-white/[0.04] px-[0.75em] py-[0.22em]">
          <span
            className="h-[0.38em] w-[0.38em] rounded-full shrink-0"
            style={{ backgroundColor: toneColor }}
          />
          <span className="font-mono text-[0.5em] font-semibold uppercase tracking-[0.2em] text-zinc-200">
            {accessLevel}
          </span>
        </div>
      </div>

      {/* Architectural Conference Spec Block (fills the mid-card cleanly) */}
      <div className="relative z-10 mt-[0.85em] w-full rounded-[0.6em] border border-white/[0.1] bg-white/[0.025] overflow-hidden">
        <div className="flex items-center justify-between px-[0.75em] py-[0.42em] border-b border-white/[0.08] bg-white/[0.03]">
          <div className="flex items-center gap-[0.4em]">
            <img
              src="/images/Logo.png"
              alt=""
              className="w-[1.05em] h-[1.05em] object-contain"
            />
            <span className="font-mono text-[0.52em] font-bold uppercase tracking-[0.18em] text-white">
              Resolve MUN 2.0
            </span>
          </div>
          <span className="font-mono text-[0.46em] uppercase tracking-[0.14em] text-zinc-400">
            Hyderabad
          </span>
        </div>
        <div className="grid grid-cols-2 divide-x divide-white/[0.08] text-left">
          <div className="px-[0.7em] py-[0.46em]">
            <span className="block font-mono text-[0.42em] uppercase tracking-[0.16em] text-zinc-500">
              Dates
            </span>
            <span className="mt-[0.12em] block text-[0.58em] font-semibold text-zinc-100">
              26–27 Dec 2026
            </span>
          </div>
          <div className="px-[0.7em] py-[0.46em]">
            <span className="block font-mono text-[0.42em] uppercase tracking-[0.16em] text-zinc-500">
              Venue
            </span>
            <span className="mt-[0.12em] block truncate text-[0.58em] font-semibold text-zinc-100">
              Northfield Int&apos;l
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Barcode & Serial */}
      <div className="relative z-10 mt-auto w-full border-t border-dashed border-[#27272c] pt-[0.58em]">
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${bars.width} 20`}
          preserveAspectRatio="none"
          className="block h-[1.55em] w-full text-white/90"
        >
          <path d={bars.d} fill="currentColor" />
        </svg>
        <div className="mt-[0.26em] text-center font-mono text-[0.52em] tracking-[0.34em] text-zinc-400">
          {digits}
        </div>
      </div>
    </div>
  );
}

export default function SecretariatIdCardsPage() {
  const [customBios, setCustomBios] = useState([]);
  const [topCodes, setTopCodes] = useState([]);
  const [extraCards, setExtraCards] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState(null); // null = all selected
  const [sides, setSides] = useState("both"); // "front" | "back" | "both"
  const [layout, setLayout] = useState("single"); // "single" (exact 3.65×5.45 in page) | "a4" (2 per A4 landscape sheet)
  const [showHole, setShowHole] = useState(true);
  const [previewFace, setPreviewFace] = useState("front");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({
    name: "",
    role: "Secretariat",
    bio: "",
    image: "",
    tone: 1,
  });

  useEffect(() => {
    fetch("/api/referrals?mode=secretariatBios", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success) {
          if (Array.isArray(j.bios)) setCustomBios(j.bios);
          if (Array.isArray(j.topCodes)) setTopCodes(j.topCodes);
        }
      })
      .catch(() => {});
  }, []);

  const members = useMemo(() => {
    const claimedEmails = new Set(KNOWN_MEMBER_EMAILS);

    const baseMapped = BASE_MEMBERS.map((m) => {
      const override = matchOverrideForMember(m, customBios);
      if (override?.email) claimedEmails.add(override.email.toLowerCase().trim());
      const effectiveMember =
        !m.email && override?.email ? { ...m, email: override.email } : m;
      const topCode = matchReferralForMember(effectiveMember, topCodes);
      const qrUrl = topCode
        ? `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(topCode)}`
        : "https://resolvemun.in/register/delegate";
      return {
        ...effectiveMember,
        bio: override?.bio || m.bio,
        image: override?.avatarUrl || m.image,
        referralCode: topCode || "",
        qrUrl,
      };
    });

    const normKey = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const claimedFirstRole = new Set(
      baseMapped.map((m) => `${normKey(m.name).split(" ")[0] || ""}|${normKey(m.role)}`)
    );
    const dynamicExtras = [];
    for (let i = 0; i < customBios.length; i++) {
      const row = customBios[i];
      const em = String(row.email || "").toLowerCase().trim();
      if (!em || claimedEmails.has(em)) continue;
      if (!row.onboarded || !row.avatarUrl) continue;
      const firstRoleKey = `${normKey(row.fullName).split(" ")[0] || ""}|${normKey(row.allottedRole)}`;
      if (firstRoleKey !== "|" && claimedFirstRole.has(firstRoleKey)) continue;
      claimedEmails.add(em);
      if (firstRoleKey !== "|") claimedFirstRole.add(firstRoleKey);

      const dynMember = {
        id: `sec-auto-${em.replace(/[^a-z0-9]/g, "").slice(0, 14)}`,
        name: row.fullName || em.split("@")[0],
        email: em,
        role: row.allottedRole || "Secretariat",
        team: "Resolve MUN 2.0",
        image: row.avatarUrl,
        bio: row.bio || `${row.allottedRole || "Secretariat"} at Resolve MUN 2.0.`,
        tone: ((baseMapped.length + dynamicExtras.length) % 5) + 1,
      };
      const topCode = matchReferralForMember(dynMember, topCodes);
      dynamicExtras.push({
        ...dynMember,
        referralCode: topCode || "",
        qrUrl: topCode
          ? `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(topCode)}`
          : "https://resolvemun.in/register/delegate",
      });
    }

    return [...baseMapped, ...dynamicExtras, ...extraCards];
  }, [customBios, topCodes, extraCards]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, search]);

  const isSelected = (id) => (selectedIds === null ? true : selectedIds.has(id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = prev === null ? new Set(members.map((m) => m.id)) : new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedMembers = useMemo(
    () => members.filter((m) => isSelected(m.id)),
    [members, selectedIds]
  );

  const printPages = useMemo(() => {
    const items = [];
    for (const m of selectedMembers) {
      if (sides === "front" || sides === "both") {
        items.push({ key: `${m.id}-front`, member: m, face: "front" });
      }
      if (sides === "back" || sides === "both") {
        items.push({ key: `${m.id}-back`, member: m, face: "back" });
      }
    }
    return items;
  }, [selectedMembers, sides]);

  const a4Sheets = useMemo(() => {
    const sheets = [];
    for (let i = 0; i < printPages.length; i += 2) {
      sheets.push(printPages.slice(i, i + 2));
    }
    return sheets;
  }, [printPages]);

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!newMember.name.trim()) return;
    const id = `custom-${Date.now()}`;
    setExtraCards((prev) => [
      ...prev,
      {
        id,
        name: newMember.name.trim(),
        role: newMember.role.trim() || "Secretariat",
        team: "Resolve MUN 2.0",
        bio: newMember.bio.trim() || `${newMember.role.trim() || "Secretariat"} at Resolve MUN 2.0.`,
        image: newMember.image || "",
        tone: Number(newMember.tone) || 1,
        qrUrl: "https://resolvemun.in/register/delegate",
      },
    ]);
    if (selectedIds !== null) {
      setSelectedIds((prev) => new Set([...prev, id]));
    }
    setNewMember({ name: "", role: "Secretariat", bio: "", image: "", tone: 1 });
    setShowAddModal(false);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* Dynamic @page rules matching exact 3.65 × 5.45 inch print size */}
      <style jsx global>{`
        @media print {
          @page {
            size: ${layout === "single" ? "3.65in 5.45in" : "A4 landscape"};
            margin: 0;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: ${layout === "single" ? "#0b0b0f" : "#ffffff"} !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .print-card-page {
            width: 3.65in;
            height: 5.45in;
            page-break-after: always;
            break-after: page;
            overflow: hidden;
            margin: 0;
            padding: 0;
          }
          .print-card-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          .print-a4-sheet {
            width: 297mm;
            height: 210mm;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.4in;
            background: #ffffff;
            page-break-after: always;
            break-after: page;
          }
          .print-a4-sheet:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
        @media screen {
          .print-only {
            display: none !important;
          }
        }
      `}</style>

      {/* SCREEN UI (hidden during print) */}
      <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Admin</span>
              </Link>
              <span className="text-zinc-700">/</span>
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">
                Exact 3.65&quot; × 5.45&quot; Print Studio
              </span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white m-0"
              style={{ fontFamily: "'Oswald', sans-serif" }}
            >
              Secretariat ID Cards ({selectedMembers.length} / {members.length})
            </h1>
            <p className="text-xs text-zinc-400 mt-1 m-0">
              Exact same lanyard badge design from the website — sized to <strong className="text-white">3.65 × 5.45 inches</strong>. Click <strong className="text-white">Print / Save PDF</strong> and enable <em>Background graphics</em>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="h-9 px-3.5 rounded-lg border border-white/15 bg-zinc-950 hover:bg-zinc-900 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Card</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={selectedMembers.length === 0}
              className="h-9 px-4 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-40 text-black text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF ({printPages.length} {printPages.length === 1 ? "face" : "faces"})</span>
            </button>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="py-4 flex flex-wrap items-center gap-3 border-b border-white/10 text-xs">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or role..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/12 bg-zinc-950 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="flex items-center rounded-lg border border-white/12 bg-zinc-950 p-0.5">
            {[
              { id: "single", label: 'Exact 3.65" × 5.45" PDF' },
              { id: "a4", label: "A4 Sheet (2-up)" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLayout(opt.id)}
                className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  layout === opt.id ? "bg-white text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-white/12 bg-zinc-950 p-0.5">
            {[
              { id: "both", label: "Front + Back" },
              { id: "front", label: "Front Only" },
              { id: "back", label: "Back Only" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSides(opt.id)}
                className={`h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  sides === opt.id ? "bg-white text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-white/12 bg-zinc-950 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewFace("front")}
              className={`h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                previewFace === "front" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-white"
              }`}
            >
              Preview Front
            </button>
            <button
              type="button"
              onClick={() => setPreviewFace("back")}
              className={`h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                previewFace === "back" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-white"
              }`}
            >
              Preview Back
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={showHole}
              onChange={(e) => setShowHole(e.target.checked)}
              className="rounded border-white/20 bg-zinc-900"
            />
            <span>Show punch slot</span>
          </label>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(null)}
              className="text-xs font-mono text-zinc-400 hover:text-white underline cursor-pointer"
            >
              Select All
            </button>
            <span className="text-zinc-700">·</span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-mono text-zinc-400 hover:text-white underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Live Card Preview Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredMembers.map((m) => {
            const checked = isSelected(m.id);
            return (
              <div key={m.id} className="group flex flex-col gap-2">
                <div
                  onClick={() => toggleSelect(m.id)}
                  className={`relative cursor-pointer transition-all rounded-2xl p-1.5 border ${
                    checked
                      ? "border-white/40 bg-white/[0.04]"
                      : "border-white/10 opacity-45 hover:opacity-75"
                  }`}
                >
                  <div className="absolute top-3 right-3 z-20 h-6 w-6 rounded-full flex items-center justify-center border border-white/30 bg-black/80">
                    {checked && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                  </div>
                  <div className="w-full" style={{ containerType: "inline-size" }}>
                    <SecretariatIdCard
                      item={m}
                      face={previewFace}
                      showHole={showHole}
                      printExact={false}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between px-1 text-[11px] font-mono text-zinc-400">
                  <span className="truncate">{m.name}</span>
                  <span className="text-zinc-600 shrink-0">3.65 × 5.45 in</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PRINT-ONLY EXACT 3.65" × 5.45" OUTPUT */}
      <div className="print-only">
        {layout === "single"
          ? printPages.map((p) => (
              <div key={p.key} className="print-card-page">
                <SecretariatIdCard
                  item={p.member}
                  face={p.face}
                  showHole={showHole}
                  printExact={true}
                />
              </div>
            ))
          : a4Sheets.map((pair, idx) => (
              <div key={idx} className="print-a4-sheet">
                {pair.map((p) => (
                  <div
                    key={p.key}
                    style={{
                      outline: "0.5pt dashed #999",
                      outlineOffset: "2pt",
                    }}
                  >
                    <SecretariatIdCard
                      item={p.member}
                      face={p.face}
                      showHole={showHole}
                      printExact={true}
                    />
                  </div>
                ))}
              </div>
            ))}
      </div>

      {/* Add Custom Card Modal */}
      {showAddModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-zinc-950 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white m-0">
                Add Custom Secretariat Card
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddCustom} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full h-9 px-3 rounded-lg border border-white/15 bg-black text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Role *</label>
                <input
                  type="text"
                  required
                  value={newMember.role}
                  onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                  placeholder="e.g. USG Logistics"
                  className="w-full h-9 px-3 rounded-lg border border-white/15 bg-black text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Photo (Upload)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setNewMember((prev) => ({ ...prev, image: String(reader.result || "") }));
                    reader.readAsDataURL(file);
                  }}
                  className="w-full text-xs text-zinc-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Short Bio (Back of Card)</label>
                <textarea
                  rows={2}
                  value={newMember.bio}
                  onChange={(e) => setNewMember({ ...newMember, bio: e.target.value })}
                  placeholder="Short description for the back of the ID card..."
                  className="w-full p-2.5 rounded-lg border border-white/15 bg-black text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Top Accent Color</label>
                <div className="flex items-center gap-2">
                  {TONE_HEX.map((hex, idx) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewMember({ ...newMember, tone: idx + 1 })}
                      className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                        newMember.tone === idx + 1 ? "border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-3.5 rounded-lg border border-white/15 text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-white text-black font-bold cursor-pointer"
                >
                  Add Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
