import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Stagger-reveals elements inside `scopeEl` cleanly and reverts safely via gsap.context.
 */
export function animateStaggerReveal(scopeEl, selector, options = {}) {
  if (!scopeEl || prefersReducedMotion()) return () => {};
  const {
    y = 14,
    duration = 0.36,
    stagger = 0.055,
    delay = 0,
    ease = 'power3.out',
    useScrollTrigger = false,
  } = options;

  const ctx = gsap.context(() => {
    const targets = scopeEl.querySelectorAll(selector);
    if (!targets || targets.length === 0) return;

    if (useScrollTrigger) {
      targets.forEach((target, idx) => {
        gsap.fromTo(
          target,
          { opacity: 0, y },
          {
            opacity: 1,
            y: 0,
            duration,
            delay: idx < 2 ? idx * stagger : 0,
            ease,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: target,
              start: 'top 94%',
              once: true,
            },
          }
        );
      });
    } else {
      gsap.fromTo(
        targets,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          stagger,
          delay,
          ease,
          clearProps: 'transform,opacity',
        }
      );
    }
  }, scopeEl);

  return () => ctx.revert();
}

/**
 * Animates horizontal or vertical progress bars cleanly along their axis.
 */
export function animateScaleBars(scopeEl, selector, axis = 'x') {
  if (!scopeEl || prefersReducedMotion()) return () => {};

  const fromVars = axis === 'y' ? { scaleY: 0 } : { scaleX: 0 };
  const toVars =
    axis === 'y'
      ? {
          scaleY: 1,
          transformOrigin: 'center bottom',
          duration: 0.5,
          stagger: 0.035,
          ease: 'power2.out',
          clearProps: 'transform',
        }
      : {
          scaleX: 1,
          transformOrigin: 'left center',
          duration: 0.5,
          stagger: 0.03,
          ease: 'power2.out',
          clearProps: 'transform',
        };

  const ctx = gsap.context(() => {
    const targets = scopeEl.querySelectorAll(selector);
    if (!targets || targets.length === 0) return;
    gsap.fromTo(targets, fromVars, toVars);
  }, scopeEl);

  return () => ctx.revert();
}

/**
 * Smooth entrance animation for modal & popover dialogs.
 */
export function animateDialogEntrance(dialogEl) {
  if (!dialogEl || prefersReducedMotion()) return () => {};

  const ctx = gsap.context(() => {
    gsap.fromTo(
      dialogEl,
      { opacity: 0, y: 10, scale: 0.98 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.22,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      }
    );
  }, dialogEl);

  return () => ctx.revert();
}
