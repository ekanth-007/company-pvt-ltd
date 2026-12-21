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
 * - Keeps content visible at rest (opacity: 1) when reduced-motion is set or in jsdom tests.
 * - Uses IntersectionObserver to animate off-screen `.bp-reveal` elements smoothly as they enter the viewport.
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
    const observers = [];
    const stagedElements = new Set();

    const clearInlineMotionStyles = (elements) => {
      elements.forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
        el.style.willChange = '';
      });
    };

    const scope = createScope({ root }).add(() => {
      const heroItems = hero ? Array.from(root.querySelectorAll(staggerSelector)) : [];

      if (hero) {
        const tl = createTimeline({
          defaults: { ease, duration: 580 },
        });
        const rules = root.querySelectorAll(ruleSelector);
        if (rules.length > 0) {
          tl.add(rules, { scaleX: [0, 1], duration: 500 });
        }
        if (heroItems.length > 0) {
          tl.add(
            heroItems,
            {
              translateY: [16, 0],
              opacity: [0.15, 1],
              delay: stagger(staggerMs),
            },
            rules.length > 0 ? '-=340' : 0
          );
        }
      } else if (staggerSelector) {
        const items = Array.from(root.querySelectorAll(staggerSelector));
        if (items.length > 0) {
          const canObserve = typeof IntersectionObserver === 'function';

          if (!canObserve) {
            animate(items, {
              translateY: [10, 0],
              opacity: [0.45, 1],
              ease,
              duration: 460,
              delay: stagger(Math.min(staggerMs, 45)),
            });
          } else {
            const viewportHeight = window.innerHeight || 900;
            const immediateItems = [];
            const deferredItems = [];

            items.forEach((el) => {
              const rect = el.getBoundingClientRect();
              if (rect.top < viewportHeight * 0.96) {
                immediateItems.push(el);
              } else {
                deferredItems.push(el);
              }
            });

            if (immediateItems.length > 0) {
              immediateItems.forEach((el) => {
                el.style.willChange = 'transform, opacity';
              });
              animate(immediateItems, {
                translateY: [14, 0],
                opacity: [0.25, 1],
                ease,
                duration: 520,
                delay: stagger(Math.min(staggerMs, 50)),
                onComplete: () => {
                  clearInlineMotionStyles(immediateItems);
                },
              });
            }

            if (deferredItems.length > 0) {
              deferredItems.forEach((el) => {
                stagedElements.add(el);
                el.style.opacity = '0';
                el.style.transform = 'translateY(16px)';
                el.style.willChange = 'transform, opacity';
              });

              let pendingBatch = [];
              let batchFrame = null;

              const flushBatch = () => {
                batchFrame = null;
                if (pendingBatch.length === 0) return;
                const batch = pendingBatch;
                pendingBatch = [];
                animate(batch, {
                  translateY: [16, 0],
                  opacity: [0, 1],
                  ease,
                  duration: 560,
                  delay: stagger(Math.min(staggerMs, 55)),
                  onComplete: () => {
                    batch.forEach((el) => stagedElements.delete(el));
                    clearInlineMotionStyles(batch);
                  },
                });
              };

              const observer = new IntersectionObserver(
                (entries) => {
                  let hasNew = false;
                  entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                      observer.unobserve(entry.target);
                      pendingBatch.push(entry.target);
                      hasNew = true;
                    }
                  });
                  if (hasNew && batchFrame === null) {
                    if (typeof window.requestAnimationFrame === 'function') {
                      batchFrame = window.requestAnimationFrame(flushBatch);
                    } else {
                      flushBatch();
                    }
                  }
                },
                { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
              );

              deferredItems.forEach((el) => observer.observe(el));
              observers.push({
                disconnect: () => {
                  observer.disconnect();
                  if (batchFrame !== null && typeof window.cancelAnimationFrame === 'function') {
                    window.cancelAnimationFrame(batchFrame);
                  }
                },
              });
            }
          }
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
                duration: 840,
                delay: stagger(110, { start: 120 }),
              });
            }
          }
        }
      }
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
      if (stagedElements.size > 0) {
        clearInlineMotionStyles(Array.from(stagedElements));
        stagedElements.clear();
      }
      scope.revert();
    };
  }, [rootRef, hero, ruleSelector, staggerSelector, svgSelector, staggerMs, triggerKey]);
}
