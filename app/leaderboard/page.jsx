"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { RefreshCw, Trophy, Copy, Check, ArrowRight, Users, Award } from "lucide-react";

const LOCAL_AVATAR_BY_FIRSTNAME = {
  niveditt: "https://rlmjuuaayyffyilesfka.supabase.co/storage/v1/object/public/resolve-uploads/secretariat-avatars/soldie1god_1796912128355_1796912128356.jpg",
  abhilash: "/images/secretariat/abhilashvijayakumar-co-founder.jpg",
  poorvika: "/images/secretariat/poorvika-setti-co-founder.jpg",
  rayon: "/images/secretariat/rayon-raj-co-founder.jpg",
  jayakrishna: "/images/secretariat/jayakrishna-elapanti-co-founder.jpg",
  vibhav: "/images/secretariat/vibhav-reddy-secretary-general.jpg",
  chaitra: "/images/secretariat/chaitra-tumunuri-deputy-secretary-general.jpg",
  abhignya: "/images/secretariat/gadhiraju-abhignya-director-general.jpg",
  saanvi: "/images/secretariat/saanvichoudhury-chargedaffairs.jpg",
  abhik: "/images/secretariat/abhik-kumar-chief-advisor.jpg",
  aarav: "/images/secretariat/aarav-tiwari-special-advisor.jpg",
  nipun: "/images/secretariat/m-nipun-reddy-cheifofoperationa.png",
  methuku: "/images/secretariat/m-nipun-reddy-cheifofoperationa.png",
  likith: "/images/secretariat/sri-venkata-naga-likith-medisetti-conference-lead.jpg",
  shresth: "/images/secretariat/shresth-sinha-usg-policy.jpg",
  havish: "/images/secretariat/puramhemahavish-usgpartnerships.jpg",
  puram: "/images/secretariat/puramhemahavish-usgpartnerships.jpg",
  merlin: "/images/secretariat/merlin-margarete-head-of-logistics.jpg",
  vignesh: "/images/secretariat/vignesh-goud-usg-security.jpg",
  anshu: "/images/secretariat/anshumadhav-ochead.jpg",
  devansh: "/images/secretariat/devansh-gupta-oc-head.jpg",
  dhanvi: "/images/secretariat/dhanvi-chowdary-del-affairs.jpg",
  parinitha: "/images/secretariat/parinitha-kadiri-usg-delegate-affairs.jpg",
  dhairya: "/images/secretariat/dhairya-agarwal-usg-outreach.jpg",
  sheldon: "/images/secretariat/sheldon-muthuraj-usg-outreach.jpg",
  gnanachaitanya: "/images/secretariat/gnanachaitanya-gattupally-usg-outreach.jpg",
  ronith: "/images/secretariat/ronith-raj-head-of-design.jpg",
  charan: "/images/secretariat/charan-boddupalli-editor.jpg",
  hima: "/images/secretariat/himavarshith-cc.jpg",
  himavarshith: "/images/secretariat/himavarshith-cc.jpg",
  abhinaya: "/images/secretariat/abhinayareddy-usgcontentcreation.jpg",
  kanishka: "/images/secretariat/kanishkagundi-cc.jpg",
  keerthi: "/images/secretariat/keerthi-nagarajan-usg-cc.jpg",
  medhansh: "/images/secretariat/medhansh-r-usg-of-marketing.jpg",
  mokshagn: "/images/secretariat/mokshagnchowdary-usgmarketing.jpg",
  niyati: "/images/secretariat/niyati-usg-marketing.jpg",
};

function resolveAvatar(entry) {
  if (entry.avatarUrl) return entry.avatarUrl;
  const first = String(entry.name || "").trim().toLowerCase().split(/\s+/)[0];
  return LOCAL_AVATAR_BY_FIRSTNAME[first] || "";
}

function AvatarCircle({ entry, size = "md" }) {
  const [failed, setFailed] = useState(false);
  const src = resolveAvatar(entry);
  const dims = size === "lg" ? "w-16 h-16 sm:w-20 sm:h-20 text-lg" : size === "sm" ? "w-9 h-9 text-xs" : "w-12 h-12 text-sm";
  const initials = String(entry.name || "RM")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className={`${dims} rounded-full overflow-hidden border border-white/15 bg-zinc-900 shrink-0 flex items-center justify-center font-semibold text-zinc-300`}>
      {src && !failed ? (
        <img
          src={src}
          alt={entry.name}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

export default function LeaderboardPage() {
  const [standings, setStandings] = useState([]);
  const [summary, setSummary] = useState({ totalReferred: 0, totalVerified: 0, totalCashEarned: 0, activeBringers: 0 });
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [teamFilter, setTeamFilter] = useState("ALL"); // "ALL" | "Secretariat" | "OC"
  const [copiedCode, setCopiedCode] = useState("");

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/referrals/?mode=leaderboard", { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setStandings(Array.isArray(json.standings) ? json.standings : []);
        if (json.summary) setSummary(json.summary);
        if (json.updatedAt) setUpdatedAt(json.updatedAt);
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const filtered = useMemo(() => {
    const list =
      teamFilter === "ALL"
        ? standings
        : standings.filter((s) => s.teamType === teamFilter);
    return list.map((item, idx) => ({ ...item, displayRank: idx + 1 }));
  }, [standings, teamFilter]);

  const top3 = filtered.slice(0, 3);
  const leaderScore = Math.max(1, filtered[0]?.verifiedCount || filtered[0]?.totalCount || 1);

  const copyReferralLink = (code) => {
    const url = `https://resolvemun.in/register/delegate?ref=${encodeURIComponent(code)}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 1800);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-500">
              Resolve MUN 2.0 · Live Referral Standings
            </p>
            <h1
              className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white mt-1.5"
              style={{ fontFamily: "'Oswald', sans-serif" }}
            >
              Secretariat &amp; OC Leaderboard
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 max-w-xl">
              Live ranking of delegates referred across the Secretariat &amp; Organizing Committee. Up to ₹300 cash pool per verified delegate.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadLeaderboard}
              disabled={loading}
              className="h-9 px-3.5 rounded-md border border-white/15 bg-zinc-950 hover:bg-zinc-900 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <Link
              href="/secretariat"
              className="h-9 px-4 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>My Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 sm:p-5 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#0d0d11] to-[#070709] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Verified Referrals</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1.5">{summary.totalVerified}</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#0d0d11] to-[#070709] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Total Signups</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1.5">{summary.totalReferred}</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-emerald-950/25 to-[#070709] shadow-[inset_0_1px_0_rgba(16,185,129,0.14)]">
            <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400/80">Cash Pool Earned</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-300 mt-1.5">
              ₹{Number(summary.totalCashEarned || 0).toLocaleString("en-IN")}
            </div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#0d0d11] to-[#070709] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Active Referrers</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1.5">{summary.activeBringers}</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-white/10 bg-[#09090c] p-1">
            {[
              { id: "ALL", label: `All Team (${standings.length})` },
              { id: "Secretariat", label: `Secretariat (${standings.filter((s) => s.teamType === "Secretariat").length})` },
              { id: "OC", label: `OC (${standings.filter((s) => s.teamType === "OC").length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTeamFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  teamFilter === tab.id
                    ? "bg-white text-black font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {updatedAt && (
            <span className="text-[11px] font-mono text-zinc-500">
              Updated {new Date(updatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>

        {/* Top 3 Podium */}
        {!loading && top3.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {top3.map((entry, idx) => {
              const accents = [
                "border-amber-400/35 bg-gradient-to-b from-amber-500/[0.10] via-[#0b0b0f] to-[#070709] shadow-[inset_0_1px_0_rgba(251,191,36,0.22)]",
                "border-zinc-300/25 bg-gradient-to-b from-zinc-400/[0.08] via-[#0b0b0f] to-[#070709] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]",
                "border-orange-400/30 bg-gradient-to-b from-orange-500/[0.08] via-[#0b0b0f] to-[#070709] shadow-[inset_0_1px_0_rgba(251,146,60,0.18)]",
              ];
              const rankColors = ["text-amber-300", "text-zinc-300", "text-orange-300"];
              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-5 flex flex-col items-center text-center space-y-3 ${accents[idx]}`}
                >
                  <div className="w-full flex items-center justify-between text-[11px] font-mono">
                    <span className={`font-bold inline-flex items-center gap-1 ${rankColors[idx]}`}>
                      <Trophy className="w-3.5 h-3.5" />
                      #{entry.displayRank}
                    </span>
                    <span className="text-zinc-500 uppercase">{entry.teamType}</span>
                  </div>

                  <AvatarCircle entry={entry} size="lg" />

                  <div className="min-w-0 w-full">
                    <div className="text-base font-bold text-white truncate">{entry.name}</div>
                    <div className="text-xs text-zinc-400 truncate">{entry.role}</div>
                  </div>

                  <div className="w-full grid grid-cols-2 gap-2 pt-2 border-t border-white/10 font-mono">
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase">Verified</div>
                      <div className="text-lg font-bold text-white">
                        {entry.verifiedCount}
                        {entry.pendingCount > 0 && (
                          <span className="text-[11px] text-amber-400 font-normal"> +{entry.pendingCount}</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase">Earned</div>
                      <div className="text-lg font-bold text-emerald-400">
                        ₹{Number(entry.cashEarned || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  {entry.topCode && (
                    <button
                      type="button"
                      onClick={() => copyReferralLink(entry.topCode)}
                      className="w-full h-8 px-3 rounded-md border border-white/15 bg-black/60 hover:bg-zinc-900 text-[11px] font-mono text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedCode === entry.topCode ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-300">Copied {entry.topCode} link</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-zinc-400" />
                          <span>Code: {entry.topCode}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Full Standings Table */}
        <div className="rounded-xl border border-white/10 bg-[#060608] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-zinc-950 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4 w-14">Rank</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Code(s)</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4 text-right">Verified</th>
                  <th className="py-3 px-4 text-right">Cash Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-zinc-500 font-mono">
                      Loading live standings...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-zinc-500">
                      No active referral codes yet. Create your code at{" "}
                      <Link href="/secretariat" className="text-white underline">
                        /secretariat
                      </Link>{" "}
                      to claim #1.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => {
                    const barPct = Math.min(
                      100,
                      Math.round(((entry.verifiedCount || entry.totalCount * 0.4) / leaderScore) * 100)
                    );
                    return (
                      <tr key={entry.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-zinc-300">
                          #{entry.displayRank}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <AvatarCircle entry={entry} size="sm" />
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{entry.name}</div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {entry.role} · <span className="text-zinc-500">{entry.teamType}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-300">
                          <button
                            type="button"
                            onClick={() => copyReferralLink(entry.topCode)}
                            title="Copy referral registration link"
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-white/10 bg-zinc-950 hover:border-white/30 text-zinc-200 cursor-pointer transition-colors"
                          >
                            <span>{entry.codes.join(", ")}</span>
                            {copiedCode === entry.topCode ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 text-zinc-500" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 w-36 sm:w-44">
                          <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                entry.displayRank === 1
                                  ? "bg-amber-400"
                                  : entry.verifiedCount > 0
                                  ? "bg-emerald-400"
                                  : "bg-zinc-600"
                              }`}
                              style={{ width: `${Math.max(entry.totalCount > 0 ? 8 : 0, barPct)}%` }}
                            />
                          </div>
                          {entry.pendingCount > 0 && (
                            <div className="text-[10px] font-mono text-amber-400 mt-1">
                              +{entry.pendingCount} pending verification
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-white whitespace-nowrap">
                          {entry.verifiedCount}
                          <span className="text-zinc-500 font-normal"> / {entry.totalCount}</span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                          ₹{Number(entry.cashEarned || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Motivation CTA */}
        <div className="rounded-xl border border-white/10 bg-[#08080a] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg border border-white/10 bg-zinc-950 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Not on the board yet?</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Sign in to your Secretariat or OC portal to generate your custom code and earn up to ₹300 per verified delegate.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/secretariat"
              className="h-9 px-3.5 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              Secretariat Portal
            </Link>
            <Link
              href="/oc"
              className="h-9 px-3.5 rounded-md border border-white/15 bg-black hover:bg-zinc-900 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
            >
              OC Portal
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
