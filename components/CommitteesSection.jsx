"use client";

import React, { useState, useEffect } from "react";
import { X, ArrowUpRight } from "lucide-react";
import GlassFolder from "./ui/glass-folder";
import { COMMITTEE_AGENDAS } from "@/lib/committeeAgendas";

const SHORT_SUBTITLES = {
  disec: "Security & Disarmament",
  unhrc: "Human Rights Council",
  uncsw: "Status of Women",
  loksabha: "Indian Parliament",
  marvel: "Crisis Committee",
  ifi: "Indian Film Industry",
  ip: "International Press",
};

const COMMITTEES = COMMITTEE_AGENDAS.map((c) => ({
  ...c,
  shortMeta: SHORT_SUBTITLES[c.id] || c.fullName,
  files: [
    { id: "bg", name: "Background Guide", meta: "Coming Soon" },
    { id: "eb", name: "EB Information", meta: "Coming Soon" },
    { id: "matrix", name: "Allocation Matrix", meta: "Coming Soon" },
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
  const [folderWidth, setFolderWidth] = useState(310);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const check = () => {
        const w = window.innerWidth;
        if (w < 640) {
          // Compact 2-per-row glass folders on phones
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
      return () => window.removeEventListener("resize", check);
    }
  }, []);

  useEffect(() => {
    if (!selectedAgendaComm) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedAgendaComm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedAgendaComm]);

  const handleFileSelect = (file, comm) => {
    if (file?.id === "agenda") {
      setSelectedAgendaComm(comm);
      return;
    }
    if (typeof window !== "undefined" && window.showCustomAlert) {
      window.showCustomAlert(`${comm.label} — ${file.name} Coming Soon!`, "info");
    }
  };

  const openDelegateReg = () => {
    setSelectedAgendaComm(null);
    if (typeof window !== "undefined" && window.selectPathway) {
      window.selectPathway("delegate");
    }
  };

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
          Seven committees. Tap any folder to open its Agenda, Allocation Matrix, EB Info &amp; Background Guide.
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
