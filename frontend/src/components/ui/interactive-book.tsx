"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { RefreshCcw, X } from 'lucide-react';

export interface BookPage {
    title?: string;
    content: React.ReactNode;
    backContent?: React.ReactNode;
    pageNumber: number;
}

export interface InteractiveBookProps {
    coverImage: string;
    bookTitle?: string;
    bookAuthor?: string;
    pages: BookPage[];
    className?: string;
    width?: number | string;
    height?: number | string;
}

export function InteractiveBook({
    coverImage,
    bookTitle = "RouteWise AI",
    bookAuthor = "Privacy and Data Protection Policy",
    pages,
    className,
    width = 340,
    height = 500,
}: InteractiveBookProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [currentPageIndex, setCurrentPageIndex] = useState(-1);
    const [isHovering, setIsHovering] = useState(false);
    const [windowWidth, setWindowWidth] = useState(
        typeof window !== 'undefined' ? window.innerWidth : 1200
    );

    useEffect(() => {
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Responsive sizing calculation so open book fits within viewport
    const rawWidthNum = typeof width === 'number' ? width : 340;
    const rawHeightNum = typeof height === 'number' ? height : 500;

    let responsiveWidth = rawWidthNum;
    let responsiveHeight = rawHeightNum;

    if (windowWidth < 640) {
        // Small mobile: scale book so 2-page spread fits comfortably
        responsiveWidth = Math.min(rawWidthNum, Math.floor((windowWidth - 48) / 2));
        responsiveHeight = Math.floor(responsiveWidth * 1.4);
    } else if (windowWidth < 768) {
        responsiveWidth = 280;
        responsiveHeight = 430;
    } else if (windowWidth < 1024) {
        responsiveWidth = 310;
        responsiveHeight = 470;
    }

    const widthNum = responsiveWidth;
    const heightNum = responsiveHeight;

    const BOOK_OPEN_DURATION = 1.3;
    const EASING: [number, number, number, number] = [0.25, 0, 0, 1];

    const handleOpenBook = () => setIsOpen(true);

    const handleCloseBook = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        setIsOpen(false);
        setCurrentPageIndex(-1);
    };

    const nextPage = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (currentPageIndex < pages.length - 1) {
            setCurrentPageIndex((prev) => prev + 1);
        }
    };

    const prevPage = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (currentPageIndex >= 0) {
            setCurrentPageIndex((prev) => prev - 1);
        }
    };

    const restartBook = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        e?.preventDefault();
        setCurrentPageIndex(-1);
        setIsOpen(false);
    };

    // Keyboard navigation
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') nextPage();
            if (e.key === 'ArrowLeft') prevPage();
            if (e.key === 'Escape') handleCloseBook();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentPageIndex, pages.length]);

    return (
        <div
            className={cn(
                "relative flex items-center justify-center perspective-[2000px] w-full max-w-5xl mx-auto overflow-visible select-none py-6",
                className
            )}
            style={{
                minHeight: heightNum + 100,
            }}
        >
            <motion.div
                className="relative preserve-3d"
                style={{ width: widthNum, height: heightNum }}
                initial={{ x: 0 }}
                animate={{ x: isOpen ? widthNum / 2 : 0 }}
                transition={{ duration: BOOK_OPEN_DURATION, ease: EASING }}
            >
                {/* ── 1. Front Cover (Rotates -180 deg on open) ── */}
                <motion.div
                    className="absolute inset-0 w-full h-full origin-left"
                    initial={{ rotateY: 0, zIndex: 100 }}
                    animate={{
                        rotateY: isOpen ? -180 : isHovering ? -15 : 0,
                        zIndex: isOpen ? 0 : 100,
                    }}
                    transition={{
                        rotateY: { duration: BOOK_OPEN_DURATION, ease: EASING },
                        zIndex: { delay: isOpen ? BOOK_OPEN_DURATION * 0.6 : BOOK_OPEN_DURATION * 0.4 },
                    }}
                    style={{ transformStyle: 'preserve-3d' }}
                    onClick={!isOpen ? handleOpenBook : undefined}
                    onHoverStart={() => !isOpen && setIsHovering(true)}
                    onHoverEnd={() => setIsHovering(false)}
                >
                    {/* Front Face (Cover Exterior) - Exactly two text elements */}
                    <div
                        className="absolute inset-0 w-full h-full backface-hidden rounded-r-lg rounded-l-xs shadow-2xl cursor-pointer overflow-hidden group border border-neutral-800/80 bg-neutral-950"
                        style={{ transform: 'translateZ(0.5px)' }}
                    >
                        {/* Cover Image Background with Subtle Dark Vignette */}
                        <div
                            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105 brightness-75 contrast-125 grayscale"
                            style={{ backgroundImage: `url(${coverImage})` }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/30" />

                        {/* Title & Subtitle: Exactly two text elements only */}
                        <div className="absolute bottom-8 left-6 right-6 text-white text-left space-y-1.5 z-10">
                            <h1 className="text-2xl sm:text-3xl font-serif font-black tracking-tight drop-shadow-md leading-tight text-neutral-50">
                                RouteWise AI
                            </h1>
                            <p className="text-xs sm:text-sm font-sans font-semibold tracking-wide text-neutral-200">
                                Privacy and Data Protection Policy
                            </p>
                        </div>

                        {/* Spine Depth Highlights */}
                        <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-white/25 to-transparent opacity-40 pointer-events-none" />
                        <div className="absolute left-[12px] top-0 bottom-0 w-[1px] bg-black/40 pointer-events-none" />
                    </div>

                    {/* Back Face (Inside Left Cover upon opening) */}
                    <div
                        className="absolute inset-0 w-full h-full backface-hidden rounded-l-lg rounded-r-xs bg-[#fdfbf7] rotate-y-180 flex flex-col p-6 sm:p-8 border-r border-neutral-300 shadow-xl cursor-pointer hover:bg-[#fcfaf5] transition-colors"
                        style={{ transform: 'rotateY(180deg) translateZ(0.5px)' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            prevPage();
                        }}
                    >
                        <div className="flex-1 flex flex-col justify-center items-center text-center opacity-85">
                            <h2 className="text-xl sm:text-2xl font-serif font-bold text-neutral-900 mb-2 tracking-tight">
                                RouteWise AI
                            </h2>
                            <div className="w-12 h-[1px] bg-neutral-300 my-2" />
                            <p className="text-xs font-serif italic text-neutral-600">
                                Privacy and Data Protection Policy
                            </p>
                        </div>
                    </div>
                </motion.div>

                {/* ── 2. Pages Stack ── */}
                <div className="absolute inset-0 w-full h-full z-0" style={{ transformStyle: 'preserve-3d' }}>
                    {pages.map((page, index) => {
                        const isFlipped = index <= currentPageIndex;

                        return (
                            <motion.div
                                key={index}
                                className="absolute inset-0 w-full h-full origin-left bg-[#fdfbf7] rounded-r-lg rounded-l-xs shadow-sm border border-neutral-200"
                                style={{ transformStyle: 'preserve-3d' }}
                                initial={{ rotateY: 0, zIndex: pages.length - index }}
                                animate={{
                                    rotateY: isFlipped ? -180 : 0,
                                    zIndex: isFlipped ? index + 1 : pages.length - index,
                                }}
                                transition={{
                                    duration: 0.6,
                                    ease: [0.645, 0.045, 0.355, 1],
                                }}
                            >
                                {/* Front Face (Right Side Page) */}
                                <div
                                    className="absolute inset-0 w-full h-full backface-hidden p-6 sm:p-8 flex flex-col bg-[#fdfbf7] cursor-pointer hover:bg-[#fcfaf5] transition-colors overflow-hidden"
                                    style={{ transform: 'translateZ(0.5px)' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        nextPage();
                                    }}
                                >
                                    <div className="flex-1 flex flex-col overflow-hidden">
                                        <div className="text-[10px] text-neutral-400 text-right mb-3 font-mono tracking-wider">
                                            {page.pageNumber * 2 - 1}
                                        </div>
                                        <div className="prose prose-neutral prose-sm max-w-none text-neutral-800 leading-relaxed select-none flex-1 flex flex-col overflow-y-auto no-scrollbar">
                                            {page.title && (
                                                <h3 className="text-base sm:text-lg font-serif font-bold text-center mb-3 text-neutral-900 tracking-tight">
                                                    {page.title}
                                                </h3>
                                            )}
                                            <div className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-sans space-y-2">
                                                {page.content}
                                            </div>
                                        </div>
                                    </div>
                                    {/* Spine Shade on Left */}
                                    <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-black/8 to-transparent pointer-events-none mix-blend-multiply" />
                                </div>

                                {/* Back Face (Left Side Page when turned) */}
                                <div
                                    className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-[#fdfbf7] border-r border-neutral-300 overflow-hidden p-6 sm:p-8 flex flex-col cursor-pointer hover:bg-[#fcfaf5] transition-colors"
                                    style={{ transform: 'rotateY(180deg) translateZ(0.5px)' }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        prevPage();
                                    }}
                                >
                                    {/* Spine Shade on Right */}
                                    <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-black/8 to-transparent pointer-events-none mix-blend-multiply" />

                                    <div className="flex-1 flex flex-col overflow-hidden">
                                        <div className="text-[10px] text-neutral-400 text-left mb-3 font-mono tracking-wider">
                                            {page.pageNumber * 2}
                                        </div>
                                        <div className="prose prose-neutral prose-sm max-w-none text-neutral-800 leading-relaxed select-none flex-1 flex flex-col overflow-y-auto no-scrollbar">
                                            {page.backContent ? (
                                                <div className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-sans space-y-2">
                                                    {page.backContent}
                                                </div>
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center opacity-[0.04]">
                                                    <span className="font-serif text-6xl italic font-bold text-black">
                                                        {page.pageNumber * 2}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}

                    {/* ── 3. Back Cover (Static Final Page with Working Start from Beginning Button) ── */}
                    <div
                        className={cn(
                            "absolute inset-0 w-full h-full bg-[#fdfbf7] rounded-r-lg rounded-l-xs shadow-xl border border-neutral-300 transition-opacity duration-300",
                            currentPageIndex >= pages.length - 1 ? "z-50 pointer-events-auto" : "z-0 pointer-events-none"
                        )}
                        style={{ transform: 'translateZ(-0.5px)' }}
                    >
                        <div className="absolute inset-0 p-8 flex flex-col items-center justify-center text-center">
                            <span className="font-serif text-lg italic text-neutral-700 mb-1">End of Policy</span>
                            <p className="text-xs text-neutral-500 font-sans max-w-[200px] mb-4">
                                RouteWise AI Data Transparency Documentation
                            </p>
                            <button
                                type="button"
                                onClick={restartBook}
                                onMouseDown={(e) => e.stopPropagation()}
                                className="mt-2 flex items-center gap-2 px-5 py-2.5 rounded-full bg-neutral-200 hover:bg-neutral-300 transition-colors text-xs font-semibold text-neutral-800 cursor-pointer shadow-xs active:scale-95 z-50 pointer-events-auto select-none"
                            >
                                <RefreshCcw size={13} />
                                <span>Start from Beginning</span>
                            </button>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* ── Close Button (Top-Right when open) ── */}
            <AnimatePresence>
                {isOpen && (
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={handleCloseBook}
                        className="fixed top-20 sm:top-24 right-4 sm:right-8 p-2.5 rounded-full bg-white/80 dark:bg-neutral-900/80 hover:bg-white dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 backdrop-blur-md text-neutral-800 dark:text-neutral-100 z-[100] transition-all hover:scale-105 shadow-lg cursor-pointer"
                        title="Close Book (Esc)"
                        aria-label="Close Book"
                    >
                        <X size={20} />
                    </motion.button>
                )}
            </AnimatePresence>

            {/* ── Open Hint (Bottom when closed) ── */}
            {!isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5, duration: 0.8 }}
                    className="absolute -bottom-8 text-neutral-500 dark:text-neutral-400 text-xs font-mono font-bold tracking-widest uppercase cursor-pointer z-50 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
                    onClick={handleOpenBook}
                >
                    &bull; Click Book to Open &bull;
                </motion.div>
            )}
        </div>
    );
}

export default InteractiveBook;
