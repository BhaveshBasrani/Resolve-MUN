import Link from "next/link";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Delegation Policy, Criteria & ₹15,000 Cash Prize | Resolve MUN 2.0",
  description:
    "Official Resolve MUN 2.0 Delegation Rules: Minimum 8 delegates, individual registrations, at least 1 delegate per committee, roster sheet due 3 days prior (23 Dec 2026), and ₹15,000 Best Delegation Cash Prize (15/10/5 cumulative non-averaged scoring).",
  openGraph: {
    title: "Delegation Policy & ₹15,000 Cash Prize | Resolve MUN 2.0",
    description:
      "Min 8 delegates · Individual registrations · 1+ delegate in every committee · Roster sheet due by 23 Dec 2026 · ₹15,000 Best Delegation CP (not averaged).",
    url: "https://resolvemun.in/delegation",
  },
};

const COMMITTEES = ["UNCSW", "UNHRC", "DISEC", "IP", "Lok Sabha", "Marvel", "IFI"];

export default function DelegationGuidePage() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans selection:bg-white selection:text-black">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-14 border-b border-[#1f1f1f] bg-black/95 backdrop-blur-sm">
        <div className="max-w-4xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 !no-underline shrink-0">
            <img src="/images/Logo.svg" alt="Resolve MUN 2.0" className="w-6 h-6 object-contain" />
            <span
              className="text-base font-bold tracking-[0.12em] text-white uppercase leading-none pt-0.5"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              RESOLVE MUN 2.0
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/register/delegate"
              className="h-8 px-3 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center !no-underline transition-colors"
            >
              Register Delegate
            </Link>
            <Link
              href="/"
              className="h-8 px-3 rounded-md border border-[#262626] bg-[#0a0a0a] hover:border-zinc-500 text-xs text-zinc-300 hover:text-white inline-flex items-center !no-underline transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Hero */}
        <section className="space-y-3 border-b border-[#1c1c20] pb-8">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[#262626] bg-[#0a0a0c] text-[11px] font-mono uppercase tracking-wider text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            Official Delegation Handbook · 26–27 Dec 2026
          </div>
          <h1
            className="m-0 text-4xl sm:text-5xl font-bold tracking-wide text-white uppercase leading-none"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Delegation Policy &amp; ₹15,000 Cash Prize
          </h1>
          <p className="m-0 text-sm text-zinc-400 max-w-2xl leading-relaxed">
            Everything schools, colleges, and independent contingents need to qualify for the{" "}
            <strong className="text-white">Best Delegation Award (₹15,000 Cash Prize)</strong> at Resolve MUN 2.0,
            held at <strong className="text-white">Northfield International School, Kompally, Hyderabad</strong>.
          </p>
        </section>

        {/* 1. Mandatory Qualification Rules */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-xs font-mono uppercase tracking-[0.16em] text-zinc-400">
              01 · Mandatory Eligibility Requirements
            </h2>
            <span className="text-[11px] font-mono text-zinc-500">All 4 rules apply</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-[#1f1f24] bg-[#060608] p-5 space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Rule 01 · Minimum Size</div>
              <div className="text-base font-semibold text-white">Minimum 8 Delegates</div>
              <p className="m-0 text-xs text-zinc-400 leading-relaxed">
                A contingent must have <strong className="text-white">at least 8 registered delegates</strong> to be
                recognized as an official delegation and compete for the Best Delegation Cash Prize.
              </p>
            </div>

            <div className="rounded-xl border border-[#1f1f24] bg-[#060608] p-5 space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Rule 02 · Registration Mode</div>
              <div className="text-base font-semibold text-white">Every Member Registers Individually</div>
              <p className="m-0 text-xs text-zinc-400 leading-relaxed">
                All delegation members must complete their own individual registration at{" "}
                <Link href="/register/delegate" className="text-white underline underline-offset-2">
                  resolvemun.in/register/delegate
                </Link>{" "}
                with their school/delegation name, committee preferences, and payment proof.
              </p>
            </div>

            <div className="rounded-xl border border-[#1f1f24] bg-[#060608] p-5 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Rule 03 · Committee Spread</div>
              <div className="text-base font-semibold text-white">At Least 1 Delegate in Every Committee</div>
              <p className="m-0 text-xs text-zinc-400 leading-relaxed">
                To qualify for Best Delegation, your delegation must have <strong className="text-white">at least 1 delegate allotted in each of the 7 committees</strong>:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {COMMITTEES.map((c) => (
                  <span
                    key={c}
                    className="px-2 py-0.5 rounded border border-[#262626] bg-black text-[11px] font-mono text-zinc-200"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#1f1f24] bg-[#060608] p-5 space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Rule 04 · Roster Submission</div>
              <div className="text-base font-semibold text-white">Send Delegation Sheet Max 3 Days Prior</div>
              <p className="m-0 text-xs text-zinc-400 leading-relaxed">
                The <strong className="text-white">Delegation Head / Faculty Adviser</strong> must submit a single
                consolidated sheet (Delegate Names, Emails, Delegate IDs &amp; Allotted Committees) to Delegate Affairs{" "}
                <strong className="text-white">no later than 3 days before the conference (by 23 December 2026)</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* 2. ₹15,000 Cash Prize & Non-Averaged Scoring */}
        <section className="rounded-xl border border-[#242429] bg-[#060608] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c1c20] pb-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
                02 · Best Delegation Scoring Criteria
              </div>
              <h2 className="m-0 text-xl font-semibold text-white mt-1">
                Delegation Cash Prize: ₹15,000
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-white text-black font-mono text-xs font-bold tracking-wider">
              ₹15,000 GUARANTEED CP
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-[#222226] bg-black p-4 text-center">
              <div className="text-2xl font-mono font-bold text-white">15 pts</div>
              <div className="text-xs text-zinc-400 mt-1">Best Delegate (BD)</div>
            </div>
            <div className="rounded-lg border border-[#222226] bg-black p-4 text-center">
              <div className="text-2xl font-mono font-bold text-white">10 pts</div>
              <div className="text-xs text-zinc-400 mt-1">Outstanding Delegate (HC)</div>
            </div>
            <div className="rounded-lg border border-[#222226] bg-black p-4 text-center">
              <div className="text-2xl font-mono font-bold text-white">5 pts</div>
              <div className="text-xs text-zinc-400 mt-1">Special Mention (SM)</div>
            </div>
          </div>

          {/* Non-Averaged Rule Highlight */}
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/[0.06] p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 font-semibold">
                Important · Marksheet Will NOT Be Averaged
              </span>
            </div>
            <p className="m-0 text-xs text-zinc-200 leading-relaxed">
              Delegation scores are calculated strictly on <strong className="text-white">total cumulative points</strong>{" "}
              and will <strong className="text-white">NOT</strong> be divided or averaged by contingent size.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs font-mono">
              <div className="rounded-md border border-[#262626] bg-black/80 p-3">
                <div className="text-zinc-500 text-[10px] uppercase">Delegation A (15 Members)</div>
                <div className="text-zinc-200 mt-1">2 BDs + 1 HC = 30 + 10 = <strong className="text-white">40 pts</strong></div>
              </div>
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/[0.07] p-3">
                <div className="text-emerald-300 text-[10px] uppercase font-semibold">Delegation B (20 Members) · Winner</div>
                <div className="text-white mt-1">4 BDs + 3 HCs = 60 + 30 = <strong className="text-emerald-300">90 pts</strong></div>
              </div>
            </div>
            <p className="m-0 text-[11px] text-zinc-400">
              In the example above, <strong className="text-white">Delegation B (4 BDs &amp; 3 HCs) wins</strong>{" "}
              because total cumulative points decide the Best Delegation.
            </p>
          </div>
        </section>

        {/* 3. Where to Send Your Delegation Sheet */}
        <section className="rounded-xl border border-[#1f1f24] bg-[#060608] p-5 sm:p-6 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
            03 · Submit Delegation Sheet &amp; Contact
          </div>
          <p className="m-0 text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Once all delegates (minimum 8, covering all 7 committees) have registered individually, the Delegation Head
            should email or WhatsApp the final delegation sheet (Excel / Google Sheet / PDF) to{" "}
            <strong className="text-white">Delegate Affairs</strong> on or before{" "}
            <strong className="text-white">23 December 2026</strong>. Calling hours:{" "}
            <strong className="text-white">4:00 PM – 7:00 PM IST</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <a
              href="https://wa.me/917674853040?text=Hi%20Dhanvi%2C%20sharing%20our%20Resolve%20MUN%202.0%20Delegation%20Roster%20Sheet."
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-lg border border-[#262626] bg-black hover:border-white p-3.5 !no-underline transition-colors"
            >
              <span className="text-[10px] font-mono uppercase text-zinc-500">Delegate Affairs · 4–7 PM</span>
              <span className="text-sm font-semibold text-white mt-1">Dhanvi Chowdary</span>
              <span className="text-xs font-mono text-zinc-400 mt-0.5">+91 76748 53040</span>
            </a>

            <a
              href="https://wa.me/919573658740?text=Hi%20Parinitha%2C%20sharing%20our%20Resolve%20MUN%202.0%20Delegation%20Roster%20Sheet."
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-lg border border-[#262626] bg-black hover:border-white p-3.5 !no-underline transition-colors"
            >
              <span className="text-[10px] font-mono uppercase text-zinc-500">Delegate Affairs · 4–7 PM</span>
              <span className="text-sm font-semibold text-white mt-1">Parinitha Kadiri</span>
              <span className="text-xs font-mono text-zinc-400 mt-0.5">+91 95736 58740</span>
            </a>

            <a
              href="mailto:resolve.mun@gmail.com?subject=Resolve%20MUN%202.0%20Delegation%20Roster%20Sheet"
              className="flex flex-col justify-between rounded-lg border border-[#262626] bg-black hover:border-white p-3.5 !no-underline transition-colors"
            >
              <span className="text-[10px] font-mono uppercase text-zinc-500">Official Email</span>
              <span className="text-sm font-semibold text-white mt-1">Send Sheet via Email</span>
              <span className="text-xs font-mono text-zinc-400 mt-0.5">resolve.mun@gmail.com</span>
            </a>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/register/delegate"
              className="h-10 px-5 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-semibold inline-flex items-center !no-underline transition-colors"
            >
              Register Individual Delegate →
            </Link>
            <Link
              href="/terms"
              className="h-10 px-4 rounded-md border border-[#262626] bg-black hover:border-zinc-500 text-xs text-zinc-300 hover:text-white inline-flex items-center !no-underline transition-colors"
            >
              Read Full Conference Terms
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
