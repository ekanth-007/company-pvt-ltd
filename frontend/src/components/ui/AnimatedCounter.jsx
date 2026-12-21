import * as React from 'react';
import { animate, cubicBezier } from 'animejs';
import { prefersReducedMotion } from '@/hooks/useBlueprintReveal';

function formatCounterValue(num, padLength) {
  const rounded = Math.round(num);
  if (padLength > 0) {
    return String(rounded).padStart(padLength, '0');
  }
  return String(rounded);
}

/**
 * Visibility-triggered smooth number counter powered by Anime.js.
 * Renders the exact target value immediately when `prefers-reduced-motion` is set
 * or when IntersectionObserver is unavailable (SSR / jsdom tests).
 */
export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  duration = 720,
  padLength = 0,
  className,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const spanRef = React.useRef(null);
  const [display, setDisplay] = React.useState(() => formatCounterValue(target, padLength));

  React.useEffect(() => {
    if (
      target === 0 ||
      prefersReducedMotion() ||
      typeof IntersectionObserver !== 'function' ||
      !spanRef.current
    ) {
      setDisplay(formatCounterValue(target, padLength));
      return undefined;
    }

    const node = spanRef.current;
    let animationInstance = null;
    let played = false;
    const state = { current: 0 };

    const runCount = () => {
      if (played) return;
      played = true;
      setDisplay(formatCounterValue(0, padLength));
      animationInstance = animate(state, {
        current: [0, target],
        duration,
        ease: cubicBezier(0.16, 1, 0.3, 1),
        onUpdate: () => {
          setDisplay(formatCounterValue(state.current, padLength));
        },
        onComplete: () => {
          setDisplay(formatCounterValue(target, padLength));
        },
      });
    };

    const rect = node.getBoundingClientRect();
    if (rect.top < (window.innerHeight || 900) * 0.96) {
      runCount();
      return () => {
        animationInstance?.pause?.();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          runCount();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      animationInstance?.pause?.();
    };
  }, [target, duration, padLength]);

  return (
    <span ref={spanRef} className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
