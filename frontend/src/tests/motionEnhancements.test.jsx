import * as React from 'react';
import { act, render, screen } from '@testing-library/react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { useBlueprintParallax } from '@/hooks/useBlueprintParallax';

function ParallaxHarness({ disabled = false }) {
  const ref = React.useRef(null);
  useBlueprintParallax(ref, { speed: 0.1, maxOffset: 20, minWidth: 768, disabled });
  return (
    <div ref={ref} data-testid="parallax-target">
      Blueprint Frame
    </div>
  );
}

describe('Stage 4 motion enhancements — AnimatedCounter & useBlueprintParallax', () => {
  const originalIO = window.IntersectionObserver;
  const originalInnerWidth = window.innerWidth;

  afterEach(() => {
    window.IntersectionObserver = originalIO;
    Object.defineProperty(window, 'innerWidth', { writable: true, value: originalInnerWidth });
    vi.restoreAllMocks();
  });

  it('renders AnimatedCounter immediately at rest when IntersectionObserver is unavailable or reduced motion is active', () => {
    const { rerender } = render(<AnimatedCounter value={10} suffix=" services" />);
    expect(screen.getByText('10 services')).toBeInTheDocument();

    rerender(<AnimatedCounter value={4} padLength={2} />);
    expect(screen.getByText('04')).toBeInTheDocument();
  });

  it('triggers AnimatedCounter when IntersectionObserver reports visibility', () => {
    let ioCallback = null;
    const disconnectSpy = vi.fn();

    window.IntersectionObserver = class MockIO {
      constructor(cb) {
        ioCallback = cb;
      }
      observe() {}
      disconnect() {
        disconnectSpy();
      }
    };

    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 2000,
      bottom: 2040,
      left: 0,
      right: 100,
      width: 100,
      height: 40,
    });

    const { unmount } = render(<AnimatedCounter value={24} duration={50} />);
    expect(ioCallback).toBeTypeOf('function');

    act(() => {
      ioCallback([{ isIntersecting: true }]);
    });

    expect(disconnectSpy).toHaveBeenCalled();
    unmount();
  });

  it('applies GPU translate3d parallax on scroll and cleans up on unmount', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1280 });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 300,
      left: 0,
      right: 300,
      width: 300,
      height: 200,
    });

    const { unmount } = render(<ParallaxHarness />);
    const target = screen.getByTestId('parallax-target');
    expect(target.style.transform).toContain('translate3d(0,');

    unmount();
    expect(target.style.transform).toBe('');
  });

  it('skips parallax when prefers-reduced-motion is enabled', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1280 });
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

    render(<ParallaxHarness />);
    const target = screen.getByTestId('parallax-target');
    expect(target.style.transform).toBe('');
  });
});
