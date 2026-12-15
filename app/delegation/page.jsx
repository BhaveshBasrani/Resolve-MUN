"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FluidType from "@/components/ui/fluid-type";
import { ArrowUpRight, Copy, Check } from "lucide-react";

const COMMITTEES = [
  "DISEC",
  "UNHRC",
  "UNCSW",
  "Lok Sabha",
  "IP",
  "Marvel",
  "IFI",
];

const CELL =
  "relative bg-[#030304] p-7 sm:p-9 transition-all duration-300 hover:bg-[#07070b] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),inset_0_1px_24px_rgba(255,255,255,0.03)]";

export default function DelegationCriteriaPage() {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyUrl = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/delegation`
        : "https://resolvemun.in/delegation";
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col selection:bg-white selection:text-black">
      <Navbar />

      <main className="flex-1 w-full">
        {/* FLOATING FLUID TYPE HERO — NO BOX, HOVERING IN PURE BLACK */}
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 pt-28 sm:pt-32 pb-12 sm:pb-16">
          <div
            className="w-full h-[190px] sm:h-[290px] md:h-[360px] font-extrabold tracking-tight"
            style={{ fontFamily: "'Oswald', sans-serif" }}
          >
            <FluidType
              lines={["DELEGATION", "CRITERIA"]}
              colors={["#0a45ff", "#22d3ee", "#e8321f", "#ff8a1f"]}
              outline="rgba(255,255,255,0.26)"
              spill={0.16}
              linger={1.1}
              swirl={1.0}
              aberration={50}
            />
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-6xl mx-auto">
            <p className="m-0 text-xs sm:text-sm text-zinc-400 tracking-wide">
              Resolve MUN 2.0 · 26–27 Dec 2026 · Northfield International School · 3 Trophies · ₹15,000 Cash Prize
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="h-9 px-3.5 text-xs font-mono text-zinc-400 hover:text-white border border-white/12 hover:border-white/30 bg-transparent inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUrl ? "Copied" : "Copy Link"}</span>
              </button>
              <Link
                href="/register/delegate"
                className="h-9 px-4 bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Register</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ARCHITECTURAL GAPLESS GLOSSY BENTO GRID */}
        <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-24">
          <div className="border border-white/[0.12] bg-white/[0.12] grid grid-cols-1 lg:grid-cols-12 gap-px">
            {/* 1. BEST OVERALL DELEGATION */}
            <div className={`${CELL} lg:col-span-6 flex flex-col justify-between min-h-[250px]`}>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                  01 / Top Prize
                </span>
                <h2
                  className="m-0 text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white mt-2"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  Best Overall Delegation
                </h2>
                <p className="m-0 text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed max-w-md">
                  Goes to the #1 highest-scoring delegation across the whole conference — school or private.
                </p>
              </div>
              <div className="mt-10 flex items-baseline justify-between gap-4 border-t border-white/[0.08] pt-5">
                <span
                  className="text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  ₹15,000
                </span>
                <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
                  Trophy + Cash Prize
                </span>
              </div>
            </div>

            {/* 2. BEST INSTITUTIONAL DELEGATION */}
            <div className={`${CELL} lg:col-span-3 flex flex-col justify-between min-h-[250px]`}>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                  02 / School &amp; College
                </span>
                <h3
                  className="m-0 text-xl font-bold uppercase tracking-tight text-white mt-2"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  Best Institutional
                </h3>
                <p className="m-0 text-xs text-zinc-400 mt-2.5 leading-relaxed">
                  Everyone in the delegation is from the same school or college (checked via ID).
                </p>
              </div>
              <div className="mt-8 border-t border-white/[0.08] pt-4 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>Min. 8 People</span>
                <span className="text-white">Trophy</span>
              </div>
            </div>

            {/* 3. BEST PRIVATE DELEGATION */}
            <div className={`${CELL} lg:col-span-3 flex flex-col justify-between min-h-[250px]`}>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                  03 / Private Group
                </span>
                <h3
                  className="m-0 text-xl font-bold uppercase tracking-tight text-white mt-2"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  Best Private
                </h3>
                <p className="m-0 text-xs text-zinc-400 mt-2.5 leading-relaxed">
                  Friends or mixed-school delegations competing together under one head.
                </p>
              </div>
              <div className="mt-8 border-t border-white/[0.08] pt-4 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>Min. 8 People</span>
                <span className="text-white">Trophy</span>
              </div>
            </div>

            {/* 4. POINTS BREAKDOWN */}
            <div className={`${CELL} lg:col-span-5 flex flex-col justify-between`}>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                  How Points Work
                </span>
                <h2
                  className="m-0 text-xl sm:text-2xl font-bold uppercase tracking-tight text-white mt-2"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  Points Per Award
                </h2>
              </div>

              <div className="mt-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {[
                  { label: "Best Delegate", code: "BD", pts: "15" },
                  { label: "Outstanding / High Commendation", code: "OD · HC", pts: "10" },
                  { label: "Special Mention", code: "SM", pts: "05" },
                ].map((item) => (
                  <div key={item.code} className="py-4 flex items-baseline justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-white block">{item.label}</span>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                        {item.code}
                      </span>
                    </div>
                    <span
                      className="text-2xl font-bold text-white tabular-nums"
                      style={{ fontFamily: "'Oswald', sans-serif" }}
                    >
                      {item.pts} <span className="text-[10px] font-mono font-normal text-zinc-500">PTS</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. NOT AVERAGED EXAMPLE */}
            <div className={`${CELL} lg:col-span-7 flex flex-col justify-between`}>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                  Simple Total Score
                </span>
                <h2
                  className="m-0 text-xl sm:text-2xl font-bold uppercase tracking-tight text-white mt-2"
                  style={{ fontFamily: "'Oswald', sans-serif" }}
                >
                  Points Are NOT Averaged
                </h2>
                <p className="m-0 text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                  We just add up all your awards — we don&apos;t divide by team size. If you top the whole conference, you sweep both your category trophy (Institutional or Private) AND Best Overall Delegation + ₹15,000.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/[0.08] pt-6">
                <div>
                  <span className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                    15-Person Team
                  </span>
                  <span
                    className="block text-3xl sm:text-4xl font-bold text-zinc-500 tabular-nums mt-1"
                    style={{ fontFamily: "'Oswald', sans-serif" }}
                  >
                    40 PTS
                  </span>
                  <span className="block text-xs font-mono text-zinc-500 mt-1">
                    2 BDs + 1 HC
                  </span>
                </div>

                <div className="border-l border-white/[0.10] pl-6">
                  <span className="block text-[10px] font-mono uppercase tracking-widest text-white">
                    20-Person Team · Wins
                  </span>
                  <span
                    className="block text-3xl sm:text-4xl font-bold text-white tabular-nums mt-1"
                    style={{ fontFamily: "'Oswald', sans-serif" }}
                  >
                    90 PTS
                  </span>
                  <span className="block text-xs font-mono text-zinc-300 mt-1">
                    4 BDs + 3 HCs
                  </span>
                </div>
              </div>
            </div>

            {/* 6. FOUR SIMPLE RULES */}
            <div className={`${CELL} lg:col-span-3`}>
              <span
                className="block text-3xl font-bold text-white tabular-nums"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                8+
              </span>
              <span className="block text-xs font-semibold text-white mt-2">
                Minimum 8 People
              </span>
              <p className="m-0 text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Applies to both school and private delegations.
              </p>
            </div>

            <div className={`${CELL} lg:col-span-3`}>
              <span
                className="block text-3xl font-bold text-white tabular-nums"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                7 / 7
              </span>
              <span className="block text-xs font-semibold text-white mt-2">
                1 Person Per Committee
              </span>
              <p className="m-0 text-xs text-zinc-400 mt-1.5 leading-relaxed">
                At least 1 member in {COMMITTEES.join(", ")}.
              </p>
            </div>

            <div className={`${CELL} lg:col-span-3`}>
              <span
                className="block text-3xl font-bold text-white"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                1 BY 1
              </span>
              <span className="block text-xs font-semibold text-white mt-2">
                Register Individually
              </span>
              <p className="m-0 text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Everyone fills their own form on resolvemun.in to get their pass.
              </p>
            </div>

            <div className={`${CELL} lg:col-span-3`}>
              <span
                className="block text-3xl font-bold text-white tabular-nums"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                23 DEC
              </span>
              <span className="block text-xs font-semibold text-white mt-2">
                Send Your List
              </span>
              <p className="m-0 text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Delegation Head sends the names list at least 3 days before Day 1.
              </p>
            </div>

            {/* 7. CONTACTS FOOTER CELL */}
            <div className={`${CELL} lg:col-span-12 flex flex-col md:flex-row md:items-center justify-between gap-6`}>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-xs font-mono">
                <div>
                  <span className="block text-[10px] uppercase tracking-widest text-zinc-500">
                    Delegate Affairs (4–7 PM)
                  </span>
                  <span className="text-zinc-200">
                    Dhanvi <a href="https://wa.me/917674853040" target="_blank" rel="noreferrer" className="text-white hover:underline">+91 76748 53040</a>
                    {" · "}
                    Parinitha <a href="https://wa.me/919573658740" target="_blank" rel="noreferrer" className="text-white hover:underline">+91 95736 58740</a>
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-widest text-zinc-500">
                    USG Partnerships
                  </span>
                  <span className="text-zinc-200">
                    Havish <a href="https://wa.me/918367532224" target="_blank" rel="noreferrer" className="text-white hover:underline">+91 836 753 2224</a>
                  </span>
                </div>
              </div>

              <Link
                href="/register/delegate"
                className="h-10 px-6 bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <span>Register Delegate</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
