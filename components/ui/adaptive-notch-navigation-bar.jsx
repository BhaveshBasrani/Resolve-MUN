"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Check, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PILL_X_K = 360;
const PILL_X_ZETA = 0.78;
const PILL_W_K = 380;
const PILL_W_ZETA = 0.82;

function stepSpring(x, v, target, k, zeta, dt) {
  const accel = -k * (x - target) - 2 * zeta * Math.sqrt(k) * v;
  const nv = v + accel * dt;
  const nx = x + nv * dt;
  return [nx, nv];
}

export function NotchLeftWing({ position = "top", className }) {
  const isBottom = position === "bottom";

  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      shapeRendering="geometricPrecision"
      className={cn(
        "pointer-events-none absolute right-full size-2.5 md:size-4 overflow-visible select-none text-black transition-colors duration-200",
        isBottom ? "bottom-0" : "top-0",
        className
      )}
    >
      <path
        d={
          isBottom
            ? "M 0 20 C 11.046 20 20 11.046 20 0 H 21 V 21 H 0 Z"
            : "M 0 0 C 11.046 0 20 8.954 20 20 H 21 V -1 H 0 Z"
        }
        fill="currentColor"
      />
    </svg>
  );
}

export function NotchRightWing({ position = "top", className }) {
  const isBottom = position === "bottom";

  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      shapeRendering="geometricPrecision"
      className={cn(
        "pointer-events-none absolute left-full size-2.5 md:size-4 overflow-visible select-none text-black transition-colors duration-200",
        isBottom ? "bottom-0" : "top-0",
        className
      )}
    >
      <path
        d={
          isBottom
            ? "M 20 20 C 8.954 20 0 11.046 0 0 H -1 V 21 H 20 Z"
            : "M 20 0 C 8.954 0 0 8.954 0 20 H -1 V -1 H 20 Z"
        }
        fill="currentColor"
      />
    </svg>
  );
}

export function NotchCornerLeftWing({ position = "top", className }) {
  const isBottom = position === "bottom";

  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      shapeRendering="geometricPrecision"
      className={cn(
        "pointer-events-none absolute left-0 size-2.5 md:size-4 overflow-visible select-none text-black transition-colors duration-200",
        isBottom ? "bottom-full" : "top-full",
        className
      )}
    >
      <path
        d={
          isBottom
            ? "M 0 20 H 20 C 8.954 20 0 11.046 0 0 V 20 Z"
            : "M 0 0 H 20 C 8.954 0 0 8.954 0 20 V 0 Z"
        }
        fill="currentColor"
      />
    </svg>
  );
}

export function NotchCornerRightWing({ position = "top", className }) {
  const isBottom = position === "bottom";

  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      shapeRendering="geometricPrecision"
      className={cn(
        "pointer-events-none absolute right-0 size-2.5 md:size-4 overflow-visible select-none text-black transition-colors duration-200",
        isBottom ? "bottom-full" : "top-full",
        className
      )}
    >
      <path
        d={
          isBottom
            ? "M 20 20 H 0 C 11.046 20 20 11.046 20 0 V 20 Z"
            : "M 20 0 H 0 C 11.046 0 20 8.954 20 20 V 0 Z"
        }
        fill="currentColor"
      />
    </svg>
  );
}

export const NotchItem = forwardRef(
  (
    {
      id,
      label,
      isActive,
      useSharedPill = false,
      icon: Icon,
      badge,
      disabled,
      className,
      onClick,
      onSelect,
      href,
      ...props
    },
    ref
  ) => {
    const handleClick = (event) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onSelect?.(id);
      onClick?.(event);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!disabled) {
          onSelect?.(id);
        }
      }
    };

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        aria-selected={isActive}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3.5 text-xs font-bold tracking-wider uppercase transition-colors duration-150 outline-none select-none",
          "focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-1 focus-visible:ring-offset-black",
          isActive
            ? "text-black"
            : "text-zinc-300 hover:text-white hover:bg-white/[0.08] active:bg-white/[0.12] rounded-[8px]",
          disabled && "cursor-not-allowed pointer-events-none opacity-40",
          className
        )}
        {...props}
      >
        {isActive && !useSharedPill && (
          <span className="pointer-events-none absolute inset-0 rounded-[8px] bg-white shadow-sm" />
        )}

        <span className="relative z-10 flex items-center gap-1.5">
          {Icon && (
            <Icon
              className={cn(
                "size-3.5 shrink-0 transition-colors duration-150",
                isActive ? "text-black" : "text-zinc-400 group-hover:text-white"
              )}
            />
          )}

          <span className="leading-none">{label}</span>

          {badge && (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider uppercase transition-colors",
                isActive
                  ? "bg-black text-white"
                  : "bg-white/15 text-white"
              )}
            >
              {badge}
            </span>
          )}
        </span>
      </button>
    );
  }
);
NotchItem.displayName = "NotchItem";

function NotchDropdownItem({ item, isSelected, onSelect }) {
  const Icon = item.icon;

  const handleClick = (e) => {
    onSelect(item.id, e);
  };

  return (
    <button
      type="button"
      role="option"
      data-mobile-menu-item="true"
      aria-selected={isSelected}
      disabled={item.disabled}
      onClick={handleClick}
      className={cn(
        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs uppercase tracking-wider font-semibold outline-none transition-colors duration-150 select-none",
        "focus-visible:ring-2 focus-visible:ring-white",
        isSelected
          ? "bg-white text-black font-bold"
          : "text-zinc-300 hover:bg-white/10 hover:text-white active:bg-white/15",
        item.disabled && "cursor-not-allowed pointer-events-none opacity-40"
      )}
    >
      <div className="flex items-center gap-2.5">
        {Icon && (
          <Icon
            className={cn(
              "size-4 shrink-0",
              isSelected ? "text-black" : "text-zinc-400"
            )}
          />
        )}
        <span>{item.label}</span>
      </div>

      {isSelected && <Check className="size-3.5 text-black stroke-[2.5]" />}
    </button>
  );
}

export function NotchNav({
  items = [],
  activeId: controlledActiveId,
  defaultActiveId,
  position = "top",
  logo,
  rightContent,
  showLogo = true,
  showRightContent = true,
  children,
  onActiveChange,
  className,
  ...props
}) {
  const containerRef = useRef(null);
  const tabListRef = useRef(null);
  const pillRef = useRef(null);
  const itemRefs = useRef(Object.create(null));
  const reducedMotionRef = useRef(false);
  const simRef = useRef({
    x: 0,
    vx: 0,
    tx: 0,
    w: 0,
    vw: 0,
    tw: 0,
    initialized: false,
    raf: 0,
    last: 0,
  });

  const [internalActiveId, setInternalActiveId] = useState(
    defaultActiveId || items[0]?.id || ""
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const isBottom = position === "bottom";

  const activeId =
    controlledActiveId !== undefined ? controlledActiveId : internalActiveId;

  const activeIndex = useMemo(() => {
    const index = items.findIndex((item) => item.id === activeId);
    return index >= 0 ? index : 0;
  }, [items, activeId]);

  const activeItem = items[activeIndex] || items[0];

  const paintPill = useCallback((x, w, vx) => {
    const el = pillRef.current;
    if (!el) return;
    const speed = Math.abs(vx);
    // Subtle liquid stretch during high-velocity glides; exact 1:1 scale at rest
    const scaleY = speed > 12 ? 1 - Math.min(0.055, speed * 0.00004) : 1;
    el.style.width = `${w.toFixed(2)}px`;
    el.style.transform =
      scaleY !== 1
        ? `translate3d(${x.toFixed(2)}px, 0, 0) scaleY(${scaleY.toFixed(4)})`
        : `translate3d(${x.toFixed(2)}px, 0, 0)`;
    el.style.opacity = "1";
  }, []);

  const tickPill = useCallback(
    (now) => {
      const s = simRef.current;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60;
      s.last = now;

      // Sub-stepped integration (<= 4ms) for silky 60/120/144Hz parity
      const sub = Math.max(3, Math.ceil(dt / 0.004));
      const h = dt / sub;

      for (let i = 0; i < sub; i++) {
        [s.x, s.vx] = stepSpring(s.x, s.vx, s.tx, PILL_X_K, PILL_X_ZETA, h);
        [s.w, s.vw] = stepSpring(s.w, s.vw, s.tw, PILL_W_K, PILL_W_ZETA, h);
      }

      const settled =
        Math.abs(s.x - s.tx) < 0.08 &&
        Math.abs(s.vx) < 0.35 &&
        Math.abs(s.w - s.tw) < 0.08 &&
        Math.abs(s.vw) < 0.35;

      if (settled) {
        s.x = s.tx;
        s.vx = 0;
        s.w = s.tw;
        s.vw = 0;
        s.raf = 0;
        s.last = 0;
        paintPill(s.x, s.w, 0);
        return;
      }

      paintPill(s.x, s.w, s.vx);
      s.raf = requestAnimationFrame(tickPill);
    },
    [paintPill]
  );

  const syncPillTarget = useCallback(
    (snap = false) => {
      const btn = itemRefs.current[activeId];
      if (!btn || btn.offsetWidth === 0) return;

      const tx = btn.offsetLeft;
      const tw = btn.offsetWidth;
      const s = simRef.current;
      s.tx = tx;
      s.tw = tw;

      if (snap || !s.initialized || reducedMotionRef.current) {
        if (s.raf) {
          cancelAnimationFrame(s.raf);
          s.raf = 0;
          s.last = 0;
        }
        s.x = tx;
        s.vx = 0;
        s.w = tw;
        s.vw = 0;
        s.initialized = true;
        paintPill(tx, tw, 0);
        return;
      }

      if (!s.raf) {
        s.last = 0;
        s.raf = requestAnimationFrame(tickPill);
      }
    },
    [activeId, paintPill, tickPill]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedMotionRef.current = mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    syncPillTarget(false);
  }, [syncPillTarget, items]);

  useEffect(() => {
    const listEl = tabListRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      syncPillTarget(true);
    });
    ro.observe(listEl);

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncPillTarget(true);
      });
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [syncPillTarget]);

  useEffect(() => {
    const s = simRef.current;
    return () => {
      if (s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    };
  }, []);

  const handleSelect = useCallback(
    (id, event) => {
      if (controlledActiveId === undefined) {
        setInternalActiveId(id);
      }
      setIsDropdownOpen(false);
      onActiveChange?.(id, event);
    },
    [controlledActiveId, onActiveChange]
  );

  const handleToggleDropdown = useCallback(() => {
    setIsDropdownOpen((prev) => !prev);
  }, []);

  const handleCloseDropdown = useCallback(() => {
    setIsDropdownOpen(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  return (
    <div
      className={cn(
        "fixed inset-x-0 z-[10000] pointer-events-none select-none",
        isBottom ? "bottom-0" : "top-0",
        className
      )}
      {...props}
    >
      {/* 1. Desktop Left Logo Notch */}
      {showLogo && logo && (
        <aside
          aria-label="Brand logo notch"
          className={cn(
            "hidden xl:flex absolute left-0 z-50 h-10 px-5 select-none transform-gpu will-change-transform transition-colors duration-200 bg-[#050608]/95 backdrop-blur-xl text-white pointer-events-auto border-b border-r border-white/[0.12] shadow-[0_12px_40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]",
            isBottom
              ? "bottom-0 rounded-tr-[20px] items-end pb-1"
              : "top-0 rounded-br-[20px] items-center"
          )}
        >
          <div className="flex items-center text-white">{logo}</div>
          <NotchRightWing position={position} />
          <NotchCornerLeftWing position={position} />
        </aside>
      )}

      {/* 2. Desktop Center Menu Notch */}
      <header
        role="tablist"
        aria-orientation="horizontal"
        className={cn(
          "hidden xl:flex absolute left-1/2 -translate-x-1/2 z-50 h-11 px-3.5 transform-gpu will-change-transform bg-[#050608]/95 backdrop-blur-xl text-white select-none transition-colors duration-200 pointer-events-auto border-b border-x border-white/[0.12] shadow-[0_12px_40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]",
          isBottom
            ? "bottom-0 rounded-t-[20px] items-end pb-1"
            : "top-0 rounded-b-[20px] items-center"
        )}
      >
        <NotchLeftWing position={position} />
        <NotchRightWing position={position} />

        <div ref={tabListRef} className="relative flex items-center gap-1">
          <span
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-8 rounded-[8px] bg-white shadow-sm will-change-transform"
            style={{ opacity: 0, backfaceVisibility: "hidden" }}
          />
          {items.map((item) => (
            <NotchItem
              key={item.id}
              ref={(node) => {
                if (node) {
                  itemRefs.current[item.id] = node;
                } else {
                  delete itemRefs.current[item.id];
                }
              }}
              id={item.id}
              label={item.label}
              icon={item.icon}
              badge={item.badge}
              disabled={item.disabled}
              isActive={item.id === activeId}
              useSharedPill={true}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </header>

      {/* 3. Desktop Right Action Notch */}
      {showRightContent && rightContent && (
        <aside
          aria-label="User actions notch"
          className={cn(
            "hidden xl:flex absolute right-0 z-50 h-11 px-5 select-none transform-gpu will-change-transform transition-colors duration-200 bg-[#050608]/95 backdrop-blur-xl text-white pointer-events-auto border-b border-l border-white/[0.12] shadow-[0_12px_40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]",
            isBottom
              ? "bottom-0 rounded-tl-[20px] items-end pb-1"
              : "top-0 rounded-bl-[20px] items-center"
          )}
        >
          <NotchLeftWing position={position} />
          <NotchCornerRightWing position={position} />

          <div className="flex items-center text-white">{rightContent}</div>
        </aside>
      )}

      {/* ========================================================================= */}
      {/* TABLET & MOBILE VIEW (< 1280px): SINGLE COMPACT NOTCH ISLAND              */}
      {/* ========================================================================= */}
      <div
        ref={containerRef}
        data-mobile-nav-bar="true"
        className={cn(
          "xl:hidden absolute z-50 flex flex-col transform-gpu will-change-transform bg-[#050608]/95 backdrop-blur-xl text-white select-none pointer-events-auto border-b border-x border-white/[0.14] shadow-[0_12px_40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]",
          "w-[calc(100%-20px)] sm:w-[calc(100%-28px)] max-w-lg left-1/2 -translate-x-1/2 px-2.5 sm:px-3 py-1",
          isBottom ? "bottom-0 rounded-t-[20px]" : "top-0 rounded-b-[20px]"
        )}
      >
        <NotchLeftWing position={position} className="hidden md:block" />
        <NotchRightWing position={position} className="hidden md:block" />

        {/* Unified Horizontal Bar */}
        <div
          className={cn(
            "w-full flex h-10 items-center justify-between gap-1.5 sm:gap-2",
            isBottom ? "items-baseline" : "items-center"
          )}
        >
          {/* Left Logo Slot */}
          {showLogo && logo && (
            <div className="flex min-w-0 shrink items-center text-white origin-left">
              {logo}
            </div>
          )}

          {/* Right Action & Menu Group */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Clean Mobile Menu Trigger */}
            <button
              type="button"
              aria-expanded={isDropdownOpen}
              aria-haspopup="listbox"
              aria-label="Toggle navigation menu"
              onClick={handleToggleDropdown}
              className="flex h-7 px-2 sm:px-2.5 cursor-pointer items-center justify-center gap-1 sm:gap-1.5 rounded-lg border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-mono font-semibold uppercase tracking-wider text-white outline-none transition-colors duration-150"
            >
              {isDropdownOpen ? (
                <X className="size-3.5 text-white/90" />
              ) : (
                <Menu className="size-3.5 text-white/90" />
              )}
              <span className="hidden min-[380px]:inline">Menu</span>
            </button>

            {/* Right Action Slot (Avatar / Register) */}
            {showRightContent && rightContent && (
              <div className="flex shrink-0 items-center text-white origin-right">
                {rightContent}
              </div>
            )}
          </div>
        </div>

        {/* Smooth Mobile Dropdown Drawer (CSS grid-rows glide — zero mount/unmount glitch) */}
        <div
          data-mobile-menu-drawer="true"
          data-open={isDropdownOpen ? "true" : "false"}
          aria-hidden={!isDropdownOpen}
          className={cn(
            "grid w-full will-change-[grid-template-rows,opacity] transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
            isDropdownOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          )}
        >
          <div data-mobile-menu-drawer-inner="true" className="overflow-hidden">
            <div
              role="listbox"
              className="mt-2 w-full flex flex-col gap-1 border-t border-white/10 pt-2.5 pb-1.5"
            >
              {items.map((item) => (
                <NotchDropdownItem
                  key={item.id}
                  item={item}
                  isSelected={item.id === activeId}
                  onSelect={(id, e) => handleSelect(id, e)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
