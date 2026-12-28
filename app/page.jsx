"use client";

import React from "react";
import SecretariatSection from "@/components/SecretariatSection";
import Footer from "@/components/Footer";

export default function ConcludedHomePage() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col selection:bg-white selection:text-black">
      {/* FULL-SCREEN MINIMAL HERO — NO NAVBAR, NO PILL */}
      <main className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-6 text-center overflow-hidden">
        {/* Subtle ambient radial vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 45% at 50% 48%, rgba(255,255,255,0.055) 0%, rgba(0,0,0,0) 72%)",
          }}
        />

        <div className="relative z-10 flex flex-col items-center max-w-4xl mx-auto">
          <img
            src="/images/Logo.svg"
            alt="Resolve MUN"
            className="w-11 h-11 sm:w-12 sm:h-12 object-contain mb-7 opacity-90"
          />

          <p className="m-0 text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-zinc-500 mb-4">
            26&ndash;27 December 2026 &middot; Hyderabad
          </p>

          <h1
            className="m-0 text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-white"
            style={{ fontFamily: "'Oswald', sans-serif" }}
          >
            Resolve MUN 2.0
            <br />
            Concluded.
          </h1>

          <div className="mt-7 sm:mt-8 flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80 animate-pulse" />
            <span className="text-xs sm:text-sm font-mono uppercase tracking-[0.32em] text-zinc-300">
              3.0 Loading
            </span>
          </div>
        </div>

        {/* Subtle bottom scroll cue */}
        <a
          href="#secretariat"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500 hover:text-zinc-200 transition-colors !no-underline"
        >
          The Team Who Made 2.0 Possible ↓
        </a>
      </main>

      {/* MEET THE TEAM (INTERACTIVE LANYARD RAIL) */}
      <SecretariatSection />

      <Footer />
    </div>
  );
}
