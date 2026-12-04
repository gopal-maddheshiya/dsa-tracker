import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * ScrollFadeRow: Adds edge gradient fades and subtle directional chevron cues
 * whenever its first scrollable child has clipped horizontal overflow.
 */
export default function ScrollFadeRow({
  children,
  className = '',
  fadeFromClass = 'from-surface via-surface/80',
  showChevrons = true,
}) {
  const wrapperRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const syncEdges = useCallback(() => {
    const scroller = wrapperRef.current?.firstElementChild;
    if (!scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const left = scroller.scrollLeft > 4;
    const right = maxScroll > 4 && scroller.scrollLeft < maxScroll - 4;
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, []);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const scroller = wrapper?.firstElementChild;
    if (!scroller) return;

    syncEdges();
    scroller.addEventListener('scroll', syncEdges, { passive: true });

    let ro = null;
    if (typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined') {
      ro = new window.ResizeObserver(() => syncEdges());
      ro.observe(scroller);
      if (wrapper) ro.observe(wrapper);
    } else if (typeof window !== 'undefined') {
      window.addEventListener('resize', syncEdges);
    }

    return () => {
      scroller.removeEventListener('scroll', syncEdges);
      if (ro) ro.disconnect();
      else if (typeof window !== 'undefined') window.removeEventListener('resize', syncEdges);
    };
  }, [syncEdges, children]);

  return (
    <div ref={wrapperRef} className={`relative min-w-0 max-w-full ${className}`}>
      {children}

      {/* Left overflow gradient fade */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r ${fadeFromClass} to-transparent flex items-center justify-start transition-opacity duration-200 ${
          edges.left ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {showChevrons && (
          <ChevronLeft className="w-3.5 h-3.5 text-text-secondary/80 ml-0.5" />
        )}
      </div>

      {/* Right overflow gradient fade */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 w-9 bg-gradient-to-l ${fadeFromClass} to-transparent flex items-center justify-end transition-opacity duration-200 ${
          edges.right ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {showChevrons && (
          <ChevronRight className="w-3.5 h-3.5 text-text-secondary/80 mr-0.5" />
        )}
      </div>
    </div>
  );
}
