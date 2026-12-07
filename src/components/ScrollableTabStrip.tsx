import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useClubTheme } from '../utils/clubTheme';

interface ScrollableTabStripProps {
  children: ReactNode;
  /** Tailwind gradient `from-*` color matching the strip's surface background */
  fadeFromClass?: string;
  className?: string;
  innerClassName?: string;
  ariaLabel?: string;
}

export function ScrollableTabStrip({
  children,
  fadeFromClass,
  className = '',
  innerClassName = 'flex flex-nowrap gap-1.5 md:flex-wrap',
  ariaLabel,
}: ScrollableTabStripProps) {
  const { theme } = useClubTheme();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const effectiveFade = fadeFromClass || theme.tabFadeFromClass;
  const scrollBtnClass = theme.isLight
    ? 'border-black/15 bg-white/90 text-black shadow-md hover:bg-white'
    : 'border-white/15 bg-black/70 text-white/90 shadow-md hover:bg-black/90';

  const updateEdgeState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScrollLeft((prev) => (prev === nextLeft ? prev : nextLeft));
    setCanScrollRight((prev) => (prev === nextRight ? prev : nextRight));
  }, []);

  const scrollByAmount = (delta: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    updateEdgeState();

    const handleScroll = () => updateEdgeState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateEdgeState());
      observer.observe(el);
    }
    window.addEventListener('resize', updateEdgeState, { passive: true });

    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', updateEdgeState);
      observer?.disconnect();
    };
  }, [updateEdgeState, children]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Left edge fade & scroll button when horizontally scrolled on narrow screens */}
      <div
        aria-hidden={!canScrollLeft}
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 flex w-9 items-center justify-start bg-gradient-to-r ${effectiveFade} to-transparent pl-0.5 transition-opacity duration-200 md:hidden ${
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount(-180)}
            aria-label="Scroll tabs left"
            className={`pointer-events-auto flex h-6 w-6 items-center justify-center rounded-full border backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer ${scrollBtnClass}`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Right edge fade & scroll button when horizontal sub-tabs overflow */}
      <div
        aria-hidden={!canScrollRight}
        className={`pointer-events-none absolute inset-y-0 right-0 z-20 flex w-9 items-center justify-end bg-gradient-to-l ${effectiveFade} to-transparent pr-0.5 transition-opacity duration-200 md:hidden ${
          canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollByAmount(180)}
            aria-label="Scroll tabs right"
            className={`pointer-events-auto flex h-6 w-6 items-center justify-center rounded-full border backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer ${scrollBtnClass}`}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div
        ref={scrollerRef}
        role={ariaLabel ? 'tablist' : undefined}
        aria-label={ariaLabel}
        className={`no-scrollbar overflow-x-auto scroll-smooth md:overflow-visible ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
