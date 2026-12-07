import * as React from 'react';
import { animate, createScope, createTimeline, cubicBezier, stagger, svg } from 'animejs';

export function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)')?.matches
  );
}

/**
 * Shared Anime.js choreography hook for Hallmark Blueprint pages and portals.
 * Keeps content visible at rest (opacity: 1) when reduced-motion is set or in jsdom tests.
 */
export function useBlueprintReveal(rootRef, options = {}) {
  const {
    hero = false,
    ruleSelector = '.bp-hero-rule',
    staggerSelector = '.bp-reveal',
    svgSelector = '.bp-svg-draw',
    staggerMs = 60,
    triggerKey = '',
  } = options;

  React.useEffect(() => {
    const root = rootRef?.current;
    if (!root || prefersReducedMotion()) {
      return undefined;
    }

    const ease = cubicBezier(0.16, 1, 0.3, 1);
    const scope = createScope({ root }).add(() => {
      if (hero) {
        const tl = createTimeline({
          defaults: { ease, duration: 540 },
        });
        const rules = root.querySelectorAll(ruleSelector);
        const items = root.querySelectorAll(staggerSelector);
        if (rules.length > 0) {
          tl.add(rules, { scaleX: [0, 1], duration: 480 });
        }
        if (items.length > 0) {
          tl.add(
            items,
            {
              translateY: [14, 0],
              opacity: [0.25, 1],
              delay: stagger(staggerMs),
            },
            rules.length > 0 ? '-=320' : 0
          );
        }
      } else {
        const items = root.querySelectorAll(staggerSelector);
        if (items.length > 0) {
          animate(items, {
            translateY: [10, 0],
            opacity: [0.45, 1],
            ease,
            duration: 420,
            delay: stagger(Math.min(staggerMs, 45)),
          });
        }
      }

      if (svgSelector && typeof document !== 'undefined') {
        const sample = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        if (typeof sample.getTotalLength === 'function') {
          const targets = root.querySelectorAll(svgSelector);
          if (targets.length > 0) {
            const drawables = svg.createDrawable(targets);
            if (drawables.length > 0) {
              animate(drawables, {
                draw: ['0 0', '0 1'],
                ease,
                duration: 820,
                delay: stagger(110, { start: 120 }),
              });
            }
          }
        }
      }
    });

    return () => {
      scope.revert();
    };
  }, [rootRef, hero, ruleSelector, staggerSelector, svgSelector, staggerMs, triggerKey]);
}
