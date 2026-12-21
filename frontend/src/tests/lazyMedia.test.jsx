import { act, fireEvent, render, screen } from '@testing-library/react';
import { LazyFrame } from '@/components/ui/LazyFrame';
import { LazyImage } from '@/components/ui/LazyImage';

describe('LazyImage & LazyFrame reusable media primitives', () => {
  const originalIO = window.IntersectionObserver;

  afterEach(() => {
    window.IntersectionObserver = originalIO;
    vi.restoreAllMocks();
  });

  it('loads priority LazyImage eagerly with responsive attributes and hides skeleton on load', () => {
    const { container } = render(
      <LazyImage
        priority
        src="/hero.webp"
        srcSet="/hero-640.webp 640w, /hero-1280.webp 1280w"
        sizes="(max-width: 768px) 100vw, 50vw"
        width={1280}
        height={720}
        alt="Hero architecture diagram"
      />
    );

    const img = screen.getByRole('img', { name: 'Hero architecture diagram' });
    expect(img).toHaveAttribute('src', '/hero.webp');
    expect(img).toHaveAttribute('srcset', '/hero-640.webp 640w, /hero-1280.webp 1280w');
    expect(img).toHaveAttribute('sizes', '(max-width: 768px) 100vw, 50vw');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();

    fireEvent.load(img);
    expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();
    expect(img.className).toContain('opacity-100');
  });

  it('defers below-fold LazyImage until IntersectionObserver fires and handles hover overlay + error fallback', () => {
    let ioCallback = null;
    window.IntersectionObserver = class MockIO {
      constructor(cb) {
        ioCallback = cb;
      }
      observe() {}
      disconnect() {}
    };

    const { rerender } = render(
      <LazyImage
        src="/project-preview.webp"
        aspectRatio="16 / 9"
        hoverZoom
        overlay={<span>Inspect Architecture</span>}
        alt="Portfolio preview"
      />
    );

    const img = screen.getByAltText('Portfolio preview');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).not.toHaveAttribute('src');
    expect(img.className).toContain('group-hover:scale-105');
    expect(screen.getByText('Inspect Architecture')).toBeInTheDocument();

    act(() => {
      ioCallback([{ isIntersecting: true }]);
    });
    expect(img).toHaveAttribute('src', '/project-preview.webp');

    fireEvent.error(img);
    expect(screen.getByText('Image unavailable')).toBeInTheDocument();

    rerender(<LazyImage src="/next.webp" aspectRatio="4 / 3" alt="Reset check" />);
    expect(screen.getByAltText('Reset check')).toBeInTheDocument();
  });

  it('defers LazyFrame iframe and video mounting until visible and clears skeleton on ready', () => {
    let callbacks = [];
    window.IntersectionObserver = class MockIO {
      constructor(cb) {
        callbacks.push(cb);
      }
      observe() {}
      disconnect() {}
    };

    const { container } = render(
      <div>
        <LazyFrame type="iframe" src="https://example.com/embed" title="Embedded Architecture" />
        <LazyFrame type="video" src="/demo.mp4" title="Walkthrough Video" />
      </div>
    );

    expect(screen.queryByTitle('Embedded Architecture')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Walkthrough Video')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(2);

    act(() => {
      callbacks.forEach((cb) => cb([{ isIntersecting: true }]));
    });

    const iframe = screen.getByTitle('Embedded Architecture');
    const video = screen.getByTitle('Walkthrough Video');
    expect(iframe).toHaveAttribute('loading', 'lazy');
    expect(iframe).toHaveAttribute('src', 'https://example.com/embed');
    expect(video).toHaveAttribute('preload', 'metadata');

    fireEvent.load(iframe);
    fireEvent.loadedData(video);
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(0);
  });
});
