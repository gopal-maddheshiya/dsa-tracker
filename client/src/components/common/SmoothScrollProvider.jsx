import React, { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const SmoothScrollContext = createContext({
  lenis: null,
  scrollTo: () => {},
  stop: () => {},
  start: () => {},
});

/**
 * SmoothScrollProvider
 * Global Lenis smooth scroll engine unified with GSAP's animation ticker and ScrollTrigger.
 * Automatically pauses page inertia while modals/drawers lock body scroll and restores cleanly.
 */
export function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);
  const [lenisInstance, setLenisInstance] = useState(null);
  const location = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.5,
      autoRaf: false,
      prevent: (node) => {
        if (typeof document !== 'undefined' && document.body.style.overflow === 'hidden') {
          return true;
        }
        if (!node) return false;
        return Boolean(
          node.hasAttribute?.('data-lenis-prevent') ||
          node.closest?.('[data-lenis-prevent]') ||
          node.closest?.('[role="dialog"]') ||
          node.closest?.('[role="alertdialog"]') ||
          node.closest?.('.overflow-y-auto') ||
          node.closest?.('.overflow-auto') ||
          node.closest?.('textarea')
        );
      },
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Sync Lenis pause/resume with modal body-scroll locking
    const syncBodyOverflow = () => {
      if (document.body.style.overflow === 'hidden') {
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    const observer = new MutationObserver(syncBodyOverflow);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    syncBodyOverflow();

    return () => {
      observer.disconnect();
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, []);

  // Reset scroll to top cleanly on route navigation and refresh ScrollTrigger triggers
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    const raf = typeof window !== 'undefined'
      ? window.requestAnimationFrame(() => ScrollTrigger.refresh())
      : null;
    return () => {
      if (raf !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [location.pathname]);

  const scrollTo = useCallback((target, options = {}) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 0.75, ...options });
    } else if (typeof target === 'number' && typeof window !== 'undefined') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const stop = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const contextValue = useMemo(
    () => ({ lenis: lenisInstance, scrollTo, stop, start }),
    [lenisInstance, scrollTo, stop, start]
  );

  return (
    <SmoothScrollContext.Provider value={contextValue}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export default SmoothScrollProvider;
