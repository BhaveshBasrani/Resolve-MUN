"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FluidType from "@/components/ui/fluid-type";
import { RefreshCw, Search, ArrowUpRight, Copy, Check } from "lucide-react";

const COMMITTEES = [
  { key: "DISEC", label: "DISEC" },
  { key: "UNHRC", label: "UNHRC" },
  { key: "UNCSW", label: "UNCSW" },
  { key: "Lok Sabha", label: "LOK SABHA" },
  { key: "Marvel", label: "MARVEL" },
  { key: "IFI", label: "IFI" },
];

function MatrixContent() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("c") || "";

  const resolveInitial = () => {
    const found = COMMITTEES.find(
      (c) =>
        c.key.toLowerCase() === initialParam.trim().toLowerCase() ||
        c.label.toLowerCase() === initialParam.trim().toLowerCase()
    );
    return found ? found.key : COMMITTEES[0].key;
  };

  const [activeKey, setActiveKey] = useState(resolveInitial);
  const [matrixData, setMatrixData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // 'all' | 'available' | 'taken'
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchMatrix = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/matrix${force ? "?fresh=1" : ""}`, { cache: "no-store" });
      const data = await res.json();
      if (data?.status === "success") {
        setMatrixData(data);
      }
    } catch (err) {
      console.error("Failed to fetch matrix:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatrix(false);
  }, [fetchMatrix]);

  useEffect(() => {
    if (!initialParam) return;
    const found = COMMITTEES.find(
      (c) =>
        c.key.toLowerCase() === initialParam.trim().toLowerCase() ||
        c.label.toLowerCase() === initialParam.trim().toLowerCase()
    );
    if (found) setActiveKey(found.key);
  }, [initialParam]);

  const activeComm = COMMITTEES.find((c) => c.key === activeKey) || COMMITTEES[0];
  const info = matrixData?.committees?.[activeComm.key] || null;

  const filtered = (info?.portfolios || []).filter((p) => {
    if (filter === "available" && p.taken) return false;
    if (filter === "taken" && !p.taken) return false;
    if (search.trim()) {
      return p.name.toLowerCase().includes(search.trim().toLowerCase());
    }
    return true;
  });

  const copyShareLink = () => {
    const url = `${window.location.origin}/matrix?c=${encodeURIComponent(activeComm.key)}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between antialiased selection:bg-white selection:text-black">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-16 space-y-6">
        {/* FluidType Committee Contraction Hero — Floating in Thin Air */}
        <div
          className="w-full h-[105px] sm:h-[155px] md:h-[180px] font-bold tracking-tight select-none"
          style={{ fontFamily: "'Oswald', sans-serif" }}
        >
          <FluidType
            key={activeComm.label}
            lines={[activeComm.label]}
            colors={["#0a45ff", "#22d3ee", "#e8321f", "#ff8a1f"]}
            outline="rgba(255,255,255,0.45)"
            spill={0.18}
            linger={1.1}
          />
        </div>

        {/* Committee Contractions Bar */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {COMMITTEES.map((c) => {
            const active = c.key === activeComm.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setActiveKey(c.key);
                  setSearch("");
                  setFilter("all");
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wider transition-all cursor-pointer border ${
                  active
                    ? "bg-white text-black border-white"
                    : "bg-transparent text-zinc-500 border-white/10 hover:text-white hover:border-white/25"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Editorial Hairline Matrix Container */}
        <div className="rounded-2xl border border-white/[0.1] bg-[#040405] overflow-hidden">
          {activeComm.key === "Marvel" ? (
            <div className="py-20 px-6 text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/35 bg-red-500/10 text-[10px] font-mono uppercase tracking-[0.26em] text-red-400">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                Clearance Required
              </div>
              <h2
                className="m-0 text-3xl sm:text-5xl font-extrabold uppercase tracking-[0.18em] text-white"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                CLASSIFIED
              </h2>
              <p className="m-0 text-xs font-mono uppercase tracking-widest text-zinc-500">
                Current Location: Unknown
              </p>
              <p className="m-0 text-xs sm:text-sm text-zinc-400 max-w-md mx-auto pt-1 leading-relaxed">
                The Marvel Crisis Committee allocation matrix is classified. You can still select Marvel and submit your preferred characters during registration.
              </p>
            </div>
          ) : (
            <>
          <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Minimal Underline Filter Tabs */}
            <div className="flex items-center gap-5 border-b sm:border-b-0 border-white/[0.06] pb-2 sm:pb-0">
              {[
                { id: "all", label: "All", count: info?.total ?? 0 },
                { id: "available", label: "Open", count: info?.available ?? 0 },
                { id: "taken", label: "Taken", count: info?.taken ?? 0, accent: true },
              ].map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`relative pb-1 text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? f.accent
                          ? "text-emerald-400"
                          : "text-white"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className="font-mono text-[11px] opacity-60">{f.count}</span>
                    {active && (
                      <span
                        className={`absolute inset-x-0 -bottom-[1px] h-[1.5px] rounded-full ${
                          f.accent ? "bg-emerald-400" : "bg-white"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search + Refresh + Share */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/25"
                />
              </div>
              <button
                type="button"
                onClick={() => fetchMatrix(true)}
                disabled={loading}
                title="Refresh"
                className="w-8 h-8 shrink-0 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={copyShareLink}
                title="Copy committee matrix link"
                className="w-8 h-8 shrink-0 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Hairline Grid — No Pill Boxes, No Repeated Labels */}
          <div>
            {loading && !info ? (
              <div className="py-16 text-center text-xs text-zinc-500">Loading...</div>
            ) : !info || info.total === 0 ? (
              <div className="py-16 px-6 text-center space-y-1.5">
                <p className="text-sm text-zinc-300 font-medium">{activeComm.label} matrix coming soon.</p>
                <p className="text-xs text-zinc-500">You can still register and submit your preferences.</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                No match for &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 bg-white/[0.06] gap-px">
                {filtered.map((p, idx) => (
                  <div
                    key={`${p.name}-${idx}`}
                    className={`flex items-center justify-between gap-3 px-4 py-3 text-[13px] transition-colors ${
                      p.taken
                        ? "bg-[#06130d] text-emerald-300"
                        : "bg-[#040405] text-zinc-200 hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="truncate font-normal tracking-[-0.01em]" title={p.name}>
                      {p.name}
                    </span>
                    <span
                      className={`shrink-0 w-1.5 h-1.5 rounded-full ${
                        p.taken
                          ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                          : "bg-zinc-700"
                      }`}
                      title={p.taken ? "Taken" : "Open"}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          </>
          )}

          {/* Minimal Footer */}
          <div className="px-4 py-3.5 sm:px-6 border-t border-white/[0.07] flex items-center justify-between gap-3 bg-[#040405]">
            <div className="flex items-center gap-4 text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                <span className="text-emerald-400/90">Taken</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                <span>Open</span>
              </span>
            </div>
            <Link
              href="/register/delegate"
              className="h-8 px-4 rounded-full bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 !no-underline transition-colors"
            >
              <span>Register</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function MatrixPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-zinc-500 flex items-center justify-center text-xs">
          Loading...
        </div>
      }
    >
      <MatrixContent />
    </Suspense>
  );
}
