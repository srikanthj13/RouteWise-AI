import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import imagesLoaded from 'imagesloaded';
import { cn } from '@/lib/utils';
import { GALLERY_IMAGES, GALLERY_IMAGE_DIMENSIONS } from '@/config/trailImages';

gsap.registerPlugin(ScrollTrigger);

function resolveUrl(url?: string) {
  if (!url) return url;
  if (/^(?:[a-z]+:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanUrl = url.startsWith("/") ? url.slice(1) : url;
  if (url.startsWith(cleanBase)) return url;
  return `${cleanBase}${cleanUrl}`;
}

export interface BentoItem {
  id: number | string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  content?: React.ReactNode;
  image?: string;
}

export interface StaggeredGridProps {
  images: string[];
  bentoItems: BentoItem[];
  centerText?: string;
  className?: string;
  scroller?: string | Element | Window | null;
}

export function StaggeredGrid({
  images,
  bentoItems,
  centerText = "ABOUT US",
  className,
  scroller,
}: StaggeredGridProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridFullRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const mobileDeckRef = useRef<HTMLDivElement>(null);
  const [activeBento, setActiveBento] = useState<number>(0);

  const splitText = (text: string) => {
    return text.split('').map((char, i) => (
      <span
        key={i}
        className="char inline-block will-change-transform"
        style={{ willChange: 'transform, opacity' }}
      >
        {char === ' ' ? '\u00A0' : char}
      </span>
    ));
  };

  // Image loading verification with guaranteed fallback
  useEffect(() => {
    let isCancelled = false;

    const handleLoad = () => {
      if (!isCancelled) {
        setIsLoaded(true);
      }
    };

    const imgElements = containerRef.current?.querySelectorAll('.grid__item-img img');
    if (imgElements && imgElements.length > 0) {
      const imgLoad = imagesLoaded(imgElements, handleLoad);
      const timer = setTimeout(handleLoad, 300);

      return () => {
        isCancelled = true;
        clearTimeout(timer);
        imgLoad.off('always', handleLoad);
      };
    } else {
      setIsLoaded(true);
    }
  }, [images]);

  // GSAP ScrollTrigger Animations
  useEffect(() => {
    if (!isLoaded) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return;
    }

    const ctx = gsap.context(() => {
      // 1. Heading Character Scrub Reveal Animation
      if (textRef.current) {
        const chars = textRef.current.querySelectorAll('.char');

        gsap.timeline({
          scrollTrigger: {
            trigger: textRef.current,
            scroller: scroller || undefined,
            start: 'top bottom',
            end: 'center center-=20%',
            scrub: 1,
          },
        }).from(chars, {
          ease: 'sine.out',
          yPercent: 280,
          autoAlpha: 0,
          stagger: {
            each: 0.04,
            from: 'center',
          },
        });
      }

      // 2. Desktop Staggered Grid Columns Elevation Animation
      if (gridFullRef.current) {
        const gridFullItems = gridFullRef.current.querySelectorAll('.grid__item');
        const computedCols = getComputedStyle(gridFullRef.current).getPropertyValue('grid-template-columns');
        const numColumns = computedCols ? computedCols.split(' ').length : 7;
        const middleColumnIndex = Math.floor(numColumns / 2);

        const columns: Element[][] = Array.from({ length: numColumns }, () => []);

        gridFullItems.forEach((item: Element) => {
          const colAttr = item.getAttribute('data-col');
          const columnIndex = colAttr !== null ? parseInt(colAttr, 10) : 0;
          if (columns[columnIndex]) {
            columns[columnIndex].push(item);
          }
        });

        columns.forEach((columnItems, columnIndex) => {
          const delayFactor = Math.abs(columnIndex - middleColumnIndex) * 0.18;

          gsap.timeline({
            scrollTrigger: {
              trigger: gridFullRef.current,
              scroller: scroller || undefined,
              start: 'top bottom',
              end: 'center center',
              scrub: 1.5,
            },
          })
            .from(columnItems, {
              yPercent: 420,
              autoAlpha: 0,
              delay: delayFactor,
              ease: 'sine.out',
            })
            .from(
              columnItems.map((item) => item.querySelector('.grid__item-img')).filter(Boolean),
              {
                transformOrigin: '50% 0%',
                ease: 'sine.out',
              },
              0
            );
        });

        // 3. Central Interactive Bento Container Expansion Animation
        const bentoContainer = gridFullRef.current.querySelector('.bento-container');
        if (bentoContainer) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: gridFullRef.current,
              scroller: scroller || undefined,
              start: 'top top+=15%',
              end: 'bottom center',
              scrub: 1,
              invalidateOnRefresh: true,
            },
          });

          tl.to(
            bentoContainer,
            {
              y: window.innerHeight * 0.08,
              scale: 1.35,
              zIndex: 100,
              ease: 'power2.out',
              duration: 1,
              force3D: true,
            },
            0
          );
        }
      }

      // 4. Mobile Cards Stagger Reveal Animation (< md)
      if (mobileDeckRef.current) {
        const mobileCards = mobileDeckRef.current.querySelectorAll('.mobile-bento-card');
        gsap.timeline({
          scrollTrigger: {
            trigger: mobileDeckRef.current,
            scroller: scroller || undefined,
            start: 'top bottom',
            end: 'center center',
            scrub: 1,
          },
        }).from(mobileCards, {
          y: 80,
          autoAlpha: 0,
          stagger: 0.1,
          ease: 'sine.out',
        });
      }

      ScrollTrigger.refresh();
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [isLoaded, scroller]);

  // Construct 21 grid items matching the 7x5 layout
  // Position 16 is reserved for the Bento Group (span 3 cols, replacing 16, 17, 18)
  const mixedGridItems = useMemo<(string | 'BENTO_GROUP')[]>(() => {
    const effectiveImages = images && images.length > 0 ? images : GALLERY_IMAGES;
    const items: (string | 'BENTO_GROUP')[] = Array.from(
      { length: 21 },
      (_, i) => effectiveImages[i % effectiveImages.length]
    );
    items[16] = 'BENTO_GROUP';
    return items;
  }, [images]);

  return (
    <div
      ref={containerRef}
      className={cn("relative overflow-hidden w-full select-none", className)}
      style={{ '--grid-item-translate': '0px' } as React.CSSProperties}
    >
      {/* ── Enormous Visually Dominant Center Text ── */}
      <section className="grid place-items-center w-full relative mt-[14vh] mb-[4vh] px-4">
        <div
          ref={textRef}
          aria-label={centerText}
          className="text font-black uppercase flex content-center text-[clamp(3.5rem,15vw,11rem)] tracking-tighter leading-[0.8] text-foreground transition-colors"
        >
          {splitText(centerText)}
        </div>
        <p className="mt-4 font-mono text-xs md:text-sm font-semibold uppercase tracking-[0.25em] text-muted-foreground text-center">
          Multimodal Transit Intelligence &bull; Architecture &bull; Decision Synthesis
        </p>
      </section>

      {/* ── DESKTOP & TABLET: 7-Column Staggered Visual Grid & Central Bento ── */}
      <section className="hidden md:grid place-items-center w-full relative">
        <div
          ref={gridFullRef}
          className="grid--full relative w-full my-[6vh] h-auto aspect-[1.1] max-w-none p-4 grid gap-4 grid-cols-7 grid-rows-5"
        >
          {mixedGridItems.map((item, i) => {
            // Position 16: Interactive Bento Group
            if (item === 'BENTO_GROUP') {
              if (!bentoItems || bentoItems.length === 0) return null;

              return (
                <div
                  key="bento-group"
                  data-col={2}
                  className="grid__item bento-container col-span-3 row-span-1 relative z-30 flex items-center justify-center gap-2 h-full w-full will-change-transform"
                >
                  {bentoItems.map((bentoItem, index) => {
                    const isActive = activeBento === index;

                    return (
                      <div
                        key={bentoItem.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isActive}
                        aria-label={bentoItem.title}
                        className={cn(
                          "relative cursor-pointer overflow-hidden rounded-2xl h-full transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]",
                          isActive
                            ? "bg-neutral-950 text-white shadow-2xl ring-1 ring-white/20"
                            : "bg-neutral-900/90 text-neutral-300 hover:bg-neutral-900"
                        )}
                        style={{ width: isActive ? "56%" : "11%" }}
                        onMouseEnter={() => setActiveBento(index)}
                        onClick={() => setActiveBento(index)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveBento(index);
                          }
                        }}
                      >
                        {/* Outer Border Frame */}
                        <div
                          className={cn(
                            "absolute inset-0 rounded-2xl border pointer-events-none transition-colors duration-500 z-40",
                            isActive
                              ? "border-neutral-500/60"
                              : "border-neutral-800/60"
                          )}
                        />

                        {/* Content Container */}
                        <div className="relative z-10 w-full h-full flex flex-col">
                          {/* ── Active State View ── */}
                          <div
                            className={cn(
                              "absolute inset-0 flex flex-col justify-between p-4 sm:p-5 transition-all duration-500 ease-in-out",
                              isActive
                                ? "opacity-100 translate-y-0"
                                : "opacity-0 translate-y-3 pointer-events-none"
                            )}
                          >
                            {/* Background pattern & gradient overlay */}
                            <div className="absolute inset-0 bg-neutral-950 overflow-hidden z-0 select-none">
                              {bentoItem.image ? (
                                <img
                                  src={resolveUrl(bentoItem.image)}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 opacity-40 brightness-75 grayscale contrast-125"
                                />
                              ) : (
                                <div className="absolute inset-0 opacity-20 pointer-events-none">
                                  <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                                    <defs>
                                      <pattern id={`bento-grid-${bentoItem.id}`} width="28" height="28" patternUnits="userSpaceOnUse">
                                        <path d="M 28 0 L 0 28 M 0 0 L 28 28" fill="none" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.35" />
                                        <circle cx="14" cy="14" r="2" fill="none" stroke="currentColor" strokeWidth="0.8" />
                                      </pattern>
                                    </defs>
                                    <rect width="100%" height="100%" fill={`url(#bento-grid-${bentoItem.id})`} />
                                  </svg>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none" />
                            </div>

                            {/* Active Card Top Row: Subtitle + Icon */}
                            <div className="relative z-20 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                {bentoItem.subtitle}
                              </span>
                              <div className="text-white shrink-0 size-4">
                                {bentoItem.icon}
                              </div>
                            </div>

                            {/* Active Card Bottom Row: Title + Full Description */}
                            <div className="relative z-20 space-y-1.5 pt-2">
                              <h3 className="text-xs sm:text-sm font-black tracking-tight text-white leading-tight">
                                {bentoItem.title}
                              </h3>
                              <p className="text-[10px] sm:text-xs leading-relaxed text-neutral-300 font-medium line-clamp-4">
                                {bentoItem.description}
                              </p>
                            </div>
                          </div>

                          {/* ── Inactive State View ── */}
                          <div
                            className={cn(
                              "absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 transition-all duration-500",
                              isActive
                                ? "opacity-0 scale-90 pointer-events-none"
                                : "opacity-100 scale-100"
                            )}
                          >
                            <div className="text-neutral-400 size-4">
                              {bentoItem.icon}
                            </div>
                            <span className="font-mono text-[9px] font-bold text-neutral-400 uppercase tracking-widest text-center truncate max-w-full [writing-mode:vertical-rl] rotate-180">
                              {bentoItem.title}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            // Positions 17 and 18 are covered by the col-span-3 of the Bento Group
            if (i === 17 || i === 18) return null;

            // Visual Grid Image Tiles
            if (typeof item === 'string') {
              const resolvedSrc = resolveUrl(item);
              const dimensions =
                GALLERY_IMAGE_DIMENSIONS[item] ??
                (resolvedSrc ? GALLERY_IMAGE_DIMENSIONS[resolvedSrc] : undefined);

              return (
                <figure
                  key={`img-${i}`}
                  data-col={i % 7}
                  className="grid__item m-0 relative z-10 [perspective:800px] will-change-[transform,opacity] group"
                >
                  <div className="grid__item-img w-full h-full [backface-visibility:hidden] will-change-transform rounded-xl overflow-hidden shadow-xs border border-sidebar-border bg-secondary/80 flex items-center justify-center transition-all duration-500">
                    <img
                      src={resolvedSrc}
                      alt=""
                      width={dimensions?.width}
                      height={dimensions?.height}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover grayscale contrast-110 brightness-90 transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </figure>
              );
            }

            return null;
          })}
        </div>
      </section>

      {/* ── MOBILE: Deliberate Responsive Touch-Friendly Bento Cards (< md) ── */}
      <section
        ref={mobileDeckRef}
        className="md:hidden w-full px-4 my-8 space-y-4"
      >
        <div className="space-y-3">
          {bentoItems.map((bentoItem, index) => {
            const isActive = activeBento === index;

            return (
              <div
                key={`mobile-${bentoItem.id}`}
                role="button"
                tabIndex={0}
                aria-pressed={isActive}
                onClick={() => setActiveBento(index)}
                className={cn(
                  "mobile-bento-card relative overflow-hidden rounded-2xl border transition-all duration-300 p-5 cursor-pointer",
                  isActive
                    ? "bg-neutral-950 text-white border-neutral-700 shadow-xl"
                    : "bg-secondary/70 text-foreground border-sidebar-border hover:bg-secondary"
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className={cn(
                      "size-8 rounded-lg flex items-center justify-center",
                      isActive ? "bg-white/10 text-white" : "bg-background text-foreground"
                    )}>
                      {bentoItem.icon}
                    </div>
                    <div>
                      <h3 className={cn(
                        "text-sm font-bold tracking-tight",
                        isActive ? "text-white" : "text-foreground"
                      )}>
                        {bentoItem.title}
                      </h3>
                      <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
                        {bentoItem.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>

                <div className={cn(
                  "mt-3 text-xs leading-relaxed transition-all duration-300",
                  isActive ? "text-neutral-300 block" : "text-muted-foreground hidden sm:block"
                )}>
                  {bentoItem.description}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default StaggeredGrid;
