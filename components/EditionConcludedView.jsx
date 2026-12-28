"use client";

import React from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import { CheckCircle2, ArrowLeft } from "lucide-react";

export default function EditionConcludedView({ title = "Registrations Closed", subtitle = "Resolve MUN 2.0 concluded on 26–27 December 2026 at Northfield International School, Hyderabad." }) {
  return (
    <div className="min-h-screen bg-[#050508] text-white font-sans flex flex-col justify-between antialiased selection:bg-white selection:text-black">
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
          <Link
            href="/"
            className="h-8 px-3 rounded-lg border border-white/12 bg-white/[0.03] text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d0d13] to-[#08080c] p-7 sm:p-9 text-center space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
          <div className="w-12 h-12 rounded-full border border-emerald-500/35 bg-emerald-500/10 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[10px] font-mono uppercase tracking-[0.22em] text-emerald-400">
              Edition 2.0 Concluded
            </span>
            <h1
              className="m-0 text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white"
              style={{ fontFamily: "'Oswald', sans-serif" }}
            >
              {title}
            </h1>
            <p className="m-0 text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {subtitle}
            </p>
            <p className="m-0 text-xs text-zinc-500 pt-1">
              Thank you to every delegate, OC member, EB, and partner. Stay tuned for <strong className="text-zinc-200">Resolve MUN 3.0</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/"
              className="h-10 px-5 rounded-xl bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider inline-flex items-center transition"
            >
              Back to Home
            </Link>
            <Link
              href="/dashboard"
              className="h-10 px-5 rounded-xl border border-white/15 bg-white/[0.03] text-xs text-zinc-300 hover:text-white inline-flex items-center transition"
            >
              View 2.0 Dashboard
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
