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
          className="w-full h-[110px] sm:h-[160px] md:h-[190px] font-bold tracking-tight select-none"
          style={{ fontFamily: "'Oswald', sans-serif" }}
        >
          <FluidType
            key={activeComm.label}
            lines={[activeComm.label]}
            colors={["#0a45ff", "#22d3ee", "#e8321f", "#ff8a1f"]}
            outline="rgba(255,255,255,0.28)"
            spill={0.16}
            linger={1.1}
          />
        </div>

        {/* Committee Contractions Bar — Clean horizontal scroll on phones */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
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
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wider transition-all cursor-pointer border ${
                  active
                    ? "bg-white text-black border-white"
                    : "bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white hover:border-white/25"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Minimal Controls Card */}
        <div className="rounded-2xl border border-white/10 bg-[#070709] overflow-hidden">
          <div className="p-3.5 sm:p-5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Segmented Filter */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-xl bg-white/[0.04] p-1 border border-white/[0.08] w-full sm:w-auto">
                {[
                  { id: "all", label: `All (${info?.total ?? 0})` },
                  { id: "available", label: `Open (${info?.available ?? 0})` },
                  { id: "taken", label: `Taken (${info?.taken ?? 0})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-all whitespace-nowrap ${
                      filter === f.id
                        ? "bg-white text-black shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search + Refresh + Share */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                />
              </div>
              <button
                type="button"
                onClick={() => fetchMatrix(true)}
                disabled={loading}
                title="Refresh"
                className="w-9 h-9 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={copyShareLink}
                title="Copy committee matrix link"
                className="w-9 h-9 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Portfolio List / Grid */}
          <div className="p-3.5 sm:p-5">
            {loading && !info ? (
              <div className="py-16 text-center text-xs text-zinc-500">Loading...</div>
            ) : !info || info.total === 0 ? (
              <div className="py-16 text-center space-y-1.5">
                <p className="text-sm text-zinc-300 font-medium">{activeComm.label} matrix coming soon.</p>
                <p className="text-xs text-zinc-500">You can still register and submit your preferences.</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                No match for &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {filtered.map((p, idx) => (
                  <div
                    key={`${p.name}-${idx}`}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                      p.taken
                        ? "bg-emerald-500/[0.12] border-emerald-500/35 text-emerald-100"
                        : "bg-white/[0.02] border-white/[0.08] text-zinc-200"
                    }`}
                  >
                    <span className="truncate font-medium" title={p.name}>
                      {p.name}
                    </span>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1.5 text-[10px] font-medium ${
                        p.taken ? "text-emerald-400" : "text-zinc-500"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          p.taken ? "bg-emerald-400" : "bg-zinc-600"
                        }`}
                      />
                      {p.taken ? "Taken" : "Open"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Minimal Footer */}
          <div className="px-4 py-3.5 sm:px-5 border-t border-white/[0.08] flex items-center justify-between gap-3 bg-black/40">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Green = Taken</span>
            </div>
            <Link
              href="/register/delegate"
              className="h-8 px-4 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 !no-underline transition-colors"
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
