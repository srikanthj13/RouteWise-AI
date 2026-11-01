"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface TeamRevealMember {
  /** Stable identifier used by the controlled active state. */
  id: string;
  name: string;
  role: string;
  expertise: string;
  /** Image URL. When omitted, an initial-based portrait is rendered. */
  image?: string;
  imageAlt?: string;
  /** CSS object-position value used when an image is supplied. */
  imagePosition?: string;
  /** Accent shown while the member is active. Defaults to neutral grey. */
  accent?: string;
}

export interface TeamRevealGridProps
  extends Omit<React.ComponentPropsWithoutRef<"section">, "title"> {
  eyebrow?: string;
  title?: string;
  description?: string;
  members?: readonly TeamRevealMember[];
  /** Controlled active member id. */
  activeMemberId?: string | null;
  /** Initial active member id when uncontrolled. Defaults to null (all inactive). */
  defaultActiveMemberId?: string | null;
  onActiveMemberChange?: (memberId: string | null) => void;
  /** Automatically moves the reveal between members when idle. Defaults to false. */
  autoPlay?: boolean;
  rotationInterval?: number;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function resolveAssetUrl(url?: string) {
  if (!url) return url;
  if (/^(?:[a-z]+:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanUrl = url.startsWith("/") ? url.slice(1) : url;
  if (url.startsWith(cleanBase)) return url;
  return `${cleanBase}${cleanUrl}`;
}

/**
 * Square Portrait Component
 * - Fixed 1:1 square aspect ratio.
 * - Always retains its dimensions when the outer card expands.
 * - Starts in black & white (grayscale).
 * - Transitions smoothly to full colour (grayscale-0) on hover / selection.
 */
function Portrait({ member, active }: { member: TeamRevealMember; active: boolean }) {
  const resolvedSrc = resolveAssetUrl(member.image);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl sm:rounded-[1.05rem] bg-secondary border border-sidebar-border">
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={member.imageAlt ?? member.name}
          loading="lazy"
          draggable={false}
          className={cn(
            "h-full w-full object-cover transition-all duration-500 ease-out select-none",
            active ? "scale-[1.02] grayscale-0 brightness-100 contrast-105" : "scale-100 grayscale brightness-90"
          )}
          style={{ objectPosition: member.imagePosition ?? "center top" }}
        />
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full flex-col items-center justify-center overflow-hidden transition-all duration-500 select-none",
            active
              ? "bg-gradient-to-br from-neutral-900 via-neutral-950 to-black text-white shadow-inner"
              : "bg-gradient-to-br from-neutral-800/90 to-neutral-950 text-neutral-300"
          )}
        >
          {/* Subtle architectural SVG grid overlay */}
          <svg
            className="absolute inset-0 h-full w-full opacity-15 pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id={`portrait-grid-${member.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="currentColor" />
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#portrait-grid-${member.id})`} />
          </svg>

          {/* Central Monogram */}
          <div className="relative z-10 flex flex-col items-center justify-center space-y-1">
            <span className="font-mono text-3xl sm:text-4xl font-black tracking-tight text-white drop-shadow-md">
              {initials(member.name)}
            </span>
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-neutral-400">
              RouteWise AI
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function TeamRevealGrid({
  eyebrow,
  title = "Meet the Team",
  description,
  members = [],
  activeMemberId,
  defaultActiveMemberId = null,
  onActiveMemberChange,
  autoPlay = false,
  rotationInterval = 3000,
  className,
  ...props
}: TeamRevealGridProps) {
  const [internalActiveId, setInternalActiveId] = useState<string | null>(defaultActiveMemberId);
  const isControlled = activeMemberId !== undefined;

  const memberIds = useMemo(() => new Set(members.map((member) => member.id)), [members]);
  const requestedActiveId = isControlled ? activeMemberId : internalActiveId;
  const resolvedActiveId =
    requestedActiveId && memberIds.has(requestedActiveId) ? requestedActiveId : null;

  const selectMember = useCallback(
    (memberId: string | null) => {
      if (!isControlled) setInternalActiveId(memberId);
      onActiveMemberChange?.(memberId);
    },
    [isControlled, onActiveMemberChange]
  );

  // Autoplay only if explicitly enabled (defaults to false)
  useEffect(() => {
    if (!autoPlay || members.length < 2) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      const currentIndex = members.findIndex((member) => member.id === resolvedActiveId);
      const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % members.length;
      selectMember(members[nextIndex]?.id ?? null);
    }, Math.max(rotationInterval, 1500));

    return () => window.clearInterval(timer);
  }, [autoPlay, members, resolvedActiveId, rotationInterval, selectMember]);

  return (
    <section
      className={cn("relative w-full bg-transparent text-foreground py-16 sm:py-20", className)}
      {...props}
    >
      <div className="relative mx-auto w-full max-w-5xl 2xl:max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        {(eyebrow || title || description) && (
          <header className="mx-auto mb-14 sm:mb-16 max-w-2xl text-center space-y-3">
            {eyebrow && (
              <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm leading-relaxed text-muted-foreground font-medium max-w-xl mx-auto">
                {description}
              </p>
            )}
          </header>
        )}

        {/* Three-Column Team Grid */}
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 list-none p-0 m-0">
          {members.map((member) => {
            const active = member.id === resolvedActiveId;
            const detailsId = `team-member-${member.id}-details`;

            return (
              <li key={member.id} className="relative min-w-0">
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={active}
                  aria-controls={detailsId}
                  onClick={() => selectMember(active ? null : member.id)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      selectMember(member.id);
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") {
                      selectMember(null);
                    }
                  }}
                  onFocus={() => selectMember(member.id)}
                  onBlur={() => selectMember(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      selectMember(active ? null : member.id);
                    }
                  }}
                  className="group block w-full text-left outline-none cursor-pointer select-none focus-visible:ring-2 focus-visible:ring-foreground/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-[1.4rem]"
                >
                  {/* ── OUTER BORDERED CARD (Theme-aware for light and dark modes) ── */}
                  <div
                    className={cn(
                      "relative overflow-hidden rounded-[1.35rem] border p-2 sm:p-2.5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      "bg-card/90 dark:bg-[#0a0a0a]",
                      active
                        ? "-translate-y-1 border-foreground/30 dark:border-neutral-700 shadow-lg dark:shadow-[0_20px_45px_-20px_rgba(255,255,255,0.07)]"
                        : "border-sidebar-border hover:border-sidebar-border/80"
                    )}
                  >
                    {/* 1. SQUARE PHOTOGRAPH (Preserves exact 1:1 ratio, does not shrink or resize) */}
                    <Portrait member={member} active={active} />

                    {/* 2. EXPANDABLE DESCRIPTION PANEL (Directly underneath photo, inside the same outer card) */}
                    <div
                      id={detailsId}
                      className={cn(
                        "grid transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden w-full",
                        active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="pt-3 pb-1.5 px-2">
                          <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground font-sans font-normal border-t border-sidebar-border/60 pt-2.5">
                            {member.expertise}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── MEMBER NAME (Outside underneath outer card) ── */}
                  <h3 className="mt-3.5 text-base sm:text-lg font-bold tracking-tight text-foreground text-left leading-snug">
                    {member.name}
                  </h3>

                  {/* ── MEMBER ROLE (Outside underneath name) ── */}
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-muted-foreground font-mono text-left leading-snug">
                    {member.role}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default TeamRevealGrid;
