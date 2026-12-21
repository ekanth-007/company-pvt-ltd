import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

function TestRevealPage({ triggerKey = 'all' }) {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { staggerSelector: '.bp-reveal', staggerMs: 40, triggerKey });

  return (
    <div ref={rootRef}>
      <div className="bp-reveal" data-testid="above-fold">
        Above Fold
      </div>
      <div className="bp-reveal" data-testid="below-fold">
        Below Fold
      </div>
    </div>
  );
}

describe('useBlueprintReveal scroll and reduced-motion behavior', () => {
  const originalIO = window.IntersectionObserver;

  afterEach(() => {
    window.IntersectionObserver = originalIO;
    vi.restoreAllMocks();
  });

  it('stages below-the-fold elements and reveals them smoothly when IntersectionObserver fires', () => {
    let observerCallback = null;
    const observed = [];
    const disconnected = vi.fn();

    window.IntersectionObserver = class MockIntersectionObserver {
      constructor(cb) {
        observerCallback = cb;
      }
      observe(el) {
        observed.push(el);
      }
      unobserve() {}
      disconnect() {
        disconnected();
      }
    };

    const originalGetRect = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      if (this.getAttribute('data-testid') === 'below-fold') {
        return { top: 2000, bottom: 2100, left: 0, right: 100, width: 100, height: 100 };
      }
      if (this.getAttribute('data-testid') === 'above-fold') {
        return { top: 100, bottom: 200, left: 0, right: 100, width: 100, height: 100 };
      }
      return originalGetRect.call(this);
    });

    const { unmount } = render(<TestRevealPage />);
    const belowFold = screen.getByTestId('below-fold');

    expect(observed).toContain(belowFold);
    expect(belowFold.style.opacity).toBe('0');

    observerCallback([{ target: belowFold, isIntersecting: true }]);

    unmount();
    expect(disconnected).toHaveBeenCalled();
    expect(belowFold.style.opacity).toBe('');
    expect(belowFold.style.transform).toBe('');
  });

  it('leaves elements untouched at rest when prefers-reduced-motion is enabled', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<TestRevealPage />);
    const belowFold = screen.getByTestId('below-fold');
    expect(belowFold.style.opacity).toBe('');
    expect(belowFold.style.transform).toBe('');
  });
});
