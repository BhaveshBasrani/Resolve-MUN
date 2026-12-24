"use client";

import * as React from "react";
import {
  LayoutDashboard,
  Users,
  Building2,
  UserX,
  FileCheck2,
  Mail,
  Sliders,
  ShieldCheck,
  LogOut,
  ExternalLink,
  ChevronRight,
  Database,
  Layers,
  QrCode,
  Ticket,
  ArrowRightLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./sidebar";

export function App1Sidebar({ activeTab = "overview", onTabChange, counts = {}, onLogout }) {
  const { open, isMobile, setOpen } = useSidebar();

  const NAV_ITEMS = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
      hint: "Live Analytics",
    },
    {
      id: "delegates",
      label: "Delegates",
      icon: Users,
      count: counts.delegates || 0,
      hint: "Allocations & Passes",
    },
    {
      id: "lumen",
      label: "Lumen Delegates",
      icon: Users,
      count: counts.lumen || 0,
      hint: "Lumen Transfers",
    },
    {
      id: "northfield",
      label: "Northfield",
      icon: Building2,
      count: counts.northfield || 0,
      hint: "Host School · ₹1,800",
    },
    {
      id: "socials",
      label: "Socials Passes",
      icon: Ticket,
      count: counts.socials || 0,
      hint: "₹499 Night Passes & Groups",
    },
    {
      id: "allocations",
      label: "Allocations Matrix",
      icon: Layers,
      hint: "Seat Capacities & Dossiers",
    },
    {
      id: "scanner",
      label: "Pass Scanner",
      icon: QrCode,
      hint: "Ultra-Fast Check-In",
    },
    {
      id: "delegations",
      label: "Delegations",
      icon: Building2,
      count: counts.delegations || 0,
      hint: "Institutional Rosters",
    },
    {
      id: "leads",
      label: "Abandoned Leads",
      icon: UserX,
      count: counts.leads || 0,
      hint: "Step 1-3 Telemetry",
    },
    {
      id: "oc",
      label: "OC Roster",
      icon: Users,
      count: counts.oc || 0,
      hint: "OC Plans, Proofs & Codes",
    },
    {
      id: "applications",
      label: "EB & Sec Apps",
      icon: FileCheck2,
      count: counts.applications || 0,
      hint: "EB & Sec (Closed)",
    },
    {
      id: "transfers",
      label: "Transfers",
      icon: ArrowRightLeft,
      count: counts.transfers || 0,
      hint: "Seat Transfer Requests",
    },
    {
      id: "reallocations",
      label: "Reallocations",
      icon: ArrowRightLeft,
      count: counts.reallocations || 0,
      hint: "Committee Change Requests",
      dividerAfter: true,
    },
    {
      id: "secretariat",
      label: "Secretariat Team",
      icon: ShieldCheck,
      count: counts.secretariatRoster || 0,
      hint: "Roles & Profiles",
    },
    {
      id: "users",
      label: "Site Accounts",
      icon: ShieldCheck,
      count: counts.users || 0,
      hint: "Auth Logins",
    },
    {
      id: "crm",
      label: "Broadcast CRM",
      icon: Mail,
      hint: "Direct Email Dispatch",
    },
    {
      id: "referrals",
      label: "Referrals & RES",
      icon: Ticket,
      hint: "Codes, Points & Coupons",
    },
    {
      id: "settings",
      label: "System Settings",
      icon: Sliders,
      hint: "Live Fees & Toggles",
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobile && open && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#1f1f1f] bg-black transition-all duration-200 ease-in-out md:static shrink-0 font-sans",
          open ? "w-60 max-w-[82vw]" : "w-0 md:w-14",
          !open && isMobile && "-translate-x-full overflow-hidden pointer-events-none border-r-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center gap-2.5 border-b border-[#1f1f1f] px-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#050505]">
            <img
              src="/images/Logo.svg"
              alt="Logo"
              className="h-4 w-4 object-contain"
            />
          </div>
          {open && (
            <div className="flex min-w-0 flex-col">
              <span
                className="truncate text-base font-bold tracking-[0.12em] text-white uppercase leading-none pt-0.5"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                RESOLVE MUN 2.0
              </span>
              <span className="truncate text-[10px] font-mono tracking-wider text-zinc-500 uppercase mt-0.5">
                Secretariat Console
              </span>
            </div>
          )}
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <React.Fragment key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onTabChange?.(item.id);
                  if (isMobile) setOpen(false);
                }}
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[12.5px] font-medium transition-colors cursor-pointer border",
                  isActive
                    ? "bg-[#16161a] text-white border-[#27272e]"
                    : "text-zinc-400 border-transparent hover:bg-[#0c0c0f] hover:text-zinc-100"
                )}
                title={!open ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-colors",
                    isActive ? "text-white" : "text-zinc-500 group-hover:text-zinc-200"
                  )}
                />
                {open && (
                  <div className="flex flex-1 items-center justify-between min-w-0">
                    <span className="truncate">{item.label}</span>
                    {item.count !== undefined && item.count > 0 && (
                      <span
                        className={cn(
                          "ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded",
                          isActive
                            ? "bg-white/10 text-white"
                            : "text-zinc-500"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </div>
                )}
              </button>
              {item.dividerAfter && open && <div className="my-2 border-t border-[#18181b]" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Footer Quick Actions */}
        {open ? (
          <div className="border-t border-white/10 p-3 space-y-1.5">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="h-3.5 w-3.5" />
                Live Website
              </span>
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </a>

            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock Console
            </button>
          </div>
        ) : (
          <div className="border-t border-white/10 p-2 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="p-2 text-red-400 hover:text-red-300"
              title="Lock Console"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

