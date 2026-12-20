"use client";

import React, { useState, useEffect, useCallback } from "react";
import { X, ArrowUpRight, RefreshCw, Search, ExternalLink } from "lucide-react";
import GlassFolder from "./ui/glass-folder";
import { COMMITTEE_AGENDAS } from "@/lib/committeeAgendas";

const SHORT_SUBTITLES = {
  disec: "Security & Disarmament",
  unhrc: "Human Rights Council",
  uncsw: "Status of Women",
  loksabha: "Indian Parliament",
  marvel: "Crisis Committee",
  ifi: "Indian Film Industry",
};

const COMMITTEES = COMMITTEE_AGENDAS.map((c) => ({
  ...c,
  shortMeta: SHORT_SUBTITLES[c.id] || c.fullName,
  files: [
    { id: "bg", name: "Background Guide", meta: "Coming Soon" },
    { id: "eb", name: "EB Information", meta: "Coming Soon" },
    { id: "matrix", name: "Allocation Matrix", meta: "Live Matrix" },
    {
      id: "agenda",
      name: "Agenda",
      meta: c.videoUrl ? "Watch Reveal" : "Read Now",
      art: c.art,
    },
  ],
}));

export default function CommitteesSection() {
  const [activeFolder, setActiveFolder] = useState(null);
  const [selectedAgendaComm, setSelectedAgendaComm] = useState(null);
  const [selectedMatrixComm, setSelectedMatrixComm] = useState(null);
  const [matrixData, setMatrixData] = useState(null);
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [matrixSearch, setMatrixSearch] = useState("");
  const [matrixFilter, setMatrixFilter] = useState("all"); // 'all' | 'available' | 'taken'
  const [folderWidth, setFolderWidth] = useState(310);

  const loadMatrix = useCallback(async (force = false) => {
    setMatrixLoading(true);
    try {
      const res = await fetch(`/api/matrix${force ? "?fresh=1" : ""}`, { cache: "no-store" });
      const data = await res.json();
      if (data?.status === "success") {
        setMatrixData(data);
        if (typeof window !== "undefined") {
          window.__liveMatrixData = data;
        }
      }
    } catch (err) {
      console.error("Failed to fetch allocation matrix:", err);
    } finally {
      setMatrixLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const check = () => {
        const w = window.innerWidth;
        if (w < 640) {
          const colW = Math.floor((w - 38) / 2);
          setFolderWidth(Math.max(146, Math.min(182, colW)));
        } else if (w < 1024) {
          setFolderWidth(280);
        } else {
          setFolderWidth(310);
        }
      };
      check();
      window.addEventListener("resize", check);

      // Global trigger so Registration Modal ("Live Allocation Matrices") can open this modal
      window.openAllocationMatrix = (commKey) => {
        const match =
          COMMITTEES.find(
            (c) =>
              c.key.toLowerCase() === String(commKey || "").toLowerCase() ||
              c.id.toLowerCase() === String(commKey || "").toLowerCase()
          ) || COMMITTEES[0];
        setMatrixSearch("");
        setMatrixFilter("all");
        setSelectedMatrixComm(match);
        loadMatrix(false);
      };

      return () => {
        window.removeEventListener("resize", check);
        delete window.openAllocationMatrix;
      };
    }
  }, [loadMatrix]);

  useEffect(() => {
    if (!selectedAgendaComm && !selectedMatrixComm) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSelectedAgendaComm(null);
        setSelectedMatrixComm(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedAgendaComm, selectedMatrixComm]);

  const openMatrixFor = (comm) => {
    setMatrixSearch("");
    setMatrixFilter("all");
    setSelectedMatrixComm(comm);
    loadMatrix(false);
  };

  const handleFileSelect = (file, comm) => {
    if (file?.id === "agenda") {
      setSelectedAgendaComm(comm);
      return;
    }
    if (file?.id === "matrix") {
      openMatrixFor(comm);
      return;
    }
    if (typeof window !== "undefined" && window.showCustomAlert) {
      window.showCustomAlert(`${comm.label} — ${file.name} Coming Soon!`, "info");
    }
  };

  const openDelegateReg = () => {
    setSelectedAgendaComm(null);
    setSelectedMatrixComm(null);
    if (typeof window !== "undefined" && window.selectPathway) {
      window.selectPathway("delegate");
    }
  };

  const currentMatrixInfo = selectedMatrixComm
    ? matrixData?.committees?.[selectedMatrixComm.key] || null
    : null;

  const filteredPortfolios = (currentMatrixInfo?.portfolios || []).filter((p) => {
    if (matrixFilter === "available" && p.taken) return false;
    if (matrixFilter === "taken" && !p.taken) return false;
    if (matrixSearch.trim()) {
      return p.name.toLowerCase().includes(matrixSearch.trim().toLowerCase());
    }
    return true;
  });

  return (
    <section
      id="committees"
      className="reveal relative py-14 sm:py-20 px-3 sm:px-6 lg:px-8 bg-black overflow-x-clip scroll-mt-20"
    >
      {/* Background Halftone Screen Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40 z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255, 255, 255, 0.22) 1.2px, transparent 1.2px), radial-gradient(circle, rgba(255, 255, 255, 0.08) 1.8px, transparent 1.8px)",
          backgroundSize: "16px 16px, 32px 32px",
          backgroundPosition: "0 0, 8px 8px",
          maskImage: "radial-gradient(ellipse 90% 75% at 50% 50%, black 20%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 90% 75% at 50% 50%, black 20%, transparent 85%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto text-center mb-10 sm:mb-16">
        <div className="section-label" style={{ justifyContent: "center", margin: "0 auto 10px auto" }}>
          Official Committees
        </div>
        <h2 className="font-['Bebas_Neue'] text-3xl sm:text-5xl md:text-6xl tracking-wider text-white uppercase leading-tight sm:leading-none mb-2 text-center">
          Where the Debate Happens
        </h2>
        <p className="font-['Oswald'] text-xs sm:text-sm font-normal text-zinc-400 max-w-xl mx-auto tracking-wide uppercase leading-relaxed text-center">
          Six committees. Tap any folder to open its Live Allocation Matrix, Agenda, EB Info &amp; Background Guide.
        </p>
      </div>

      {/* Interactive Glass Folders — 2 per row on phones, flex-wrap grid on tablet/desktop */}
      <div className="relative z-10 max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-y-5 gap-x-3.5 sm:gap-10 lg:gap-12 pb-6 sm:pb-8">
        {COMMITTEES.map((comm) => (
          <div
            key={comm.id}
            className={`flex justify-center transition-transform duration-300 sm:hover:scale-[1.02] ${
              activeFolder === comm.id ? "relative z-40" : "relative z-10"
            }`}
          >
            <GlassFolder
              label={comm.label}
              meta={comm.shortMeta}
              tone={comm.tone}
              art={comm.art}
              seed={comm.seed}
              files={comm.files}
              action="more"
              width={folderWidth}
              appear={false}
              open={activeFolder === comm.id}
              onOpenChange={(isOpen) => setActiveFolder(isOpen ? comm.id : null)}
              onFileSelect={(file) => handleFileSelect(file, comm)}
              menu={[
                {
                  label: "Open Live Allocation Matrix",
                  onSelect: () => openMatrixFor(comm),
                },
                {
                  label: comm.videoUrl ? "Open Agenda & Video" : "Open Agenda",
                  onSelect: () => setSelectedAgendaComm(comm),
                },
                {
                  label: "Register as Delegate",
                  onSelect: () => {
                    if (typeof window !== "undefined" && window.selectPathway) {
                      window.selectPathway("delegate");
                    }
                  },
                },
              ]}
            />
          </div>
        ))}
      </div>

      {/* Live Allocation Matrix Modal */}
      {selectedMatrixComm && (
        <div
          className="fixed inset-0 z-[100060] bg-black/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedMatrixComm.label} Allocation Matrix`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMatrixComm(null);
          }}
        >
          <div className="relative w-full max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#050507] text-white shadow-[0_32px_90px_rgba(0,0,0,0.95)]">
            {/* Header */}
            <div className="p-4 sm:p-6 border-b border-white/10 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live Allocation Matrix
                    </span>
                    {matrixData?.sheetUrl && (
                      <a
                        href={matrixData.sheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400 hover:text-white underline underline-offset-2"
                      >
                        <span>Google Sheet</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                  <h3
                    className="m-0 mt-1 text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white"
                    style={{ fontFamily: "'Oswald', sans-serif" }}
                  >
                    {selectedMatrixComm.label} · {selectedMatrixComm.fullName}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadMatrix(true)}
                    disabled={matrixLoading}
                    title="Refresh live matrix"
                    className="h-9 px-3 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/10 text-xs font-mono text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${matrixLoading ? "animate-spin" : ""}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMatrixComm(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-lg border border-white/20 bg-black hover:bg-white hover:text-black text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Committee Switcher Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {COMMITTEES.map((c) => {
                  const active = c.id === selectedMatrixComm.id;
                  const info = matrixData?.committees?.[c.key];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedMatrixComm(c);
                        setMatrixSearch("");
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer border ${
                        active
                          ? "bg-white text-black border-white font-bold"
                          : "bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/10"
                      }`}
                    >
                      {c.label}
                      {info && info.total > 0 ? ` (${info.available})` : ""}
                    </button>
                  );
                })}
              </div>

              {/* Stats + Search + Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 text-zinc-200">
                    <span className="w-2 h-2 rounded-full bg-zinc-400" />
                    Available: <strong className="text-white">{currentMatrixInfo?.available ?? "—"}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Taken: <strong className="text-emerald-200">{currentMatrixInfo?.taken ?? "—"}</strong>
                  </span>
                  <div className="inline-flex rounded-md border border-white/10 overflow-hidden">
                    {[
                      { id: "all", label: "All" },
                      { id: "available", label: "Available" },
                      { id: "taken", label: "Taken" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMatrixFilter(f.id)}
                        className={`px-2.5 py-1 text-[10px] font-mono uppercase cursor-pointer transition-colors ${
                          matrixFilter === f.id
                            ? "bg-white text-black font-bold"
                            : "bg-transparent text-zinc-400 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="Search portfolio..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>
            </div>

            {/* Matrix Grid Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {matrixLoading && !currentMatrixInfo ? (
                <div className="py-16 text-center text-xs font-mono text-zinc-400">
                  Loading live allocation matrix...
                </div>
              ) : !currentMatrixInfo || currentMatrixInfo.total === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-mono text-zinc-300">
                    {selectedMatrixComm.label} portfolio matrix is being finalized.
                  </p>
                  <p className="text-xs text-zinc-500">
                    You can still register and enter your preferred {selectedMatrixComm.id === "marvel" ? "characters" : "portfolios"} — updates sync live from the sheet.
                  </p>
                </div>
              ) : filteredPortfolios.length === 0 ? (
                <div className="py-12 text-center text-xs font-mono text-zinc-500">
                  No portfolios match &ldquo;{matrixSearch}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {filteredPortfolios.map((p, idx) => (
                    <div
                      key={`${p.name}-${idx}`}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs transition-colors ${
                        p.taken
                          ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-100"
                          : "bg-white/[0.03] border-white/10 text-zinc-100"
                      }`}
                    >
                      <span className="truncate font-medium" title={p.name}>
                        {p.name}
                      </span>
                      <span
                        className={`shrink-0 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          p.taken
                            ? "bg-emerald-500/25 text-emerald-300 font-bold"
                            : "bg-white/[0.06] text-zinc-400"
                        }`}
                      >
                        {p.taken ? "Taken" : "Open"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 sm:px-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 bg-black/60">
              <span className="text-[11px] font-mono text-zinc-500">
                Green = Already Taken · Updates live from allocations
              </span>
              <button
                type="button"
                onClick={openDelegateReg}
                className="h-9 px-4 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Register for {selectedMatrixComm.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agenda & Reveal Video Modal */}
      {selectedAgendaComm && (
        <div
          className="fixed inset-0 z-[100050] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedAgendaComm.label} Agenda`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedAgendaComm(null);
          }}
        >
          <div
            className={`relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#050506] text-white shadow-[0_32px_90px_rgba(0,0,0,0.95)] ${
              selectedAgendaComm.videoUrl
                ? "max-w-[94vw] md:max-w-5xl max-h-[92vh] overflow-y-auto"
                : "max-w-2xl max-h-[92vh] overflow-y-auto"
            }`}
          >
            <button
              type="button"
              onClick={() => setSelectedAgendaComm(null)}
              aria-label="Close"
              className="absolute top-3 right-3 z-20 w-9 h-9 rounded-lg border border-white/20 bg-black/85 hover:bg-white hover:text-black text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div
              className={
                selectedAgendaComm.videoUrl
                  ? "flex flex-col md:flex-row items-stretch"
                  : "p-6 sm:p-8"
              }
            >
              {selectedAgendaComm.videoUrl && (
                <div className="w-full md:w-[56%] bg-black flex items-center justify-center md:border-r border-white/10 p-2 sm:p-4">
                  <video
                    key={selectedAgendaComm.videoUrl}
                    src={selectedAgendaComm.videoUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-auto max-h-[84vh] rounded-xl bg-black object-contain"
                  />
                </div>
              )}

              <div
                className={
                  selectedAgendaComm.videoUrl
                    ? "hidden md:flex md:w-[44%] p-7 lg:p-8 flex-col justify-between gap-6"
                    : "flex flex-col justify-between gap-6"
                }
              >
                <div className="space-y-4">
                  <div>
                    <span className="inline-block text-[10px] font-mono uppercase tracking-[0.22em] text-zinc-400">
                      Resolve MUN 2.0 · Agenda
                    </span>
                    <h3
                      className="m-0 mt-1.5 text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white"
                      style={{ fontFamily: "'Oswald', sans-serif" }}
                    >
                      {selectedAgendaComm.label}
                    </h3>
                    <p className="m-0 mt-1 text-xs font-mono text-zinc-400">
                      {selectedAgendaComm.fullName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/12 bg-white/[0.03] p-4 sm:p-5">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-2">
                      Agenda
                    </span>
                    <p
                      className={`m-0 leading-relaxed ${
                        selectedAgendaComm.id === "marvel"
                          ? "text-2xl font-bold tracking-[0.22em] uppercase text-white font-mono"
                          : "text-sm sm:text-[15px] text-zinc-100"
                      }`}
                    >
                      {selectedAgendaComm.agenda}
                    </p>
                    {selectedAgendaComm.statusNote && (
                      <p className="m-0 mt-2 text-xs font-mono uppercase tracking-widest text-zinc-400">
                        {selectedAgendaComm.statusNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                  <span className="text-[11px] font-mono text-zinc-500">
                    26–27 Dec 2026 · Northfield International School
                  </span>
                  <button
                    type="button"
                    onClick={openDelegateReg}
                    className="h-9 px-4 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Register for {selectedAgendaComm.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
