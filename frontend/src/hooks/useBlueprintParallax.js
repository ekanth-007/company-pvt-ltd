import * as React from 'react';
import { prefersReducedMotion } from '@/hooks/useBlueprintReveal';

/**
 * Lightweight GPU-composited scroll parallax (`translate3d` only) using a passive
 * scroll listener batched via `requestAnimationFrame`.
 * Disabled automatically for `prefers-reduced-motion` and narrow viewports.
 */
export function useBlueprintParallax(targetRef, options = {}) {
  const { speed = 0.06, maxOffset = 18, minWidth = 768, disabled = false } = options;

  React.useEffect(() => {
    const el = targetRef?.current;
    if (
      !el ||
      disabled ||
      prefersReducedMotion() ||
      typeof window === 'undefined' ||
      window.innerWidth < minWidth
    ) {
      return undefined;
    }

    let rafId = null;

    const updateTransform = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 900;
      const centerDelta = rect.top + rect.height / 2 - viewportHeight / 2;
      const rawOffset = -centerDelta * speed;
      const clamped = Math.max(-maxOffset, Math.min(maxOffset, rawOffset));
      el.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0)`;
    };

    const handleScroll = () => {
      if (rafId === null && typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(updateTransform);
      }
    };

    updateTransform();
    window.addEventListener('scroll', handleScroll, { passive: true });

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const handleMotionChange = (event) => {
      if (event.matches) {
        window.removeEventListener('scroll', handleScroll);
        if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        el.style.transform = '';
      }
    };

    motionQuery?.addEventListener?.('change', handleMotionChange);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      motionQuery?.removeEventListener?.('change', handleMotionChange);
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      el.style.transform = '';
    };
  }, [targetRef, speed, maxOffset, minWidth, disabled]);
}
