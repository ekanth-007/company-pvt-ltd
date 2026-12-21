import * as React from 'react';
import { ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

/**
 * Reusable responsive image primitive with:
 * - Eager + high-priority loading when `priority` is true (for hero/LCP images)
 * - IntersectionObserver + native `loading="lazy"` deferral for below-fold images
 * - Aspect-ratio / dimension reservation to prevent layout shift (CLS)
 * - Skeleton placeholder and optional smooth hover zoom + overlay
 */
export function LazyImage({
  src,
  srcSet,
  sizes,
  alt,
  width,
  height,
  aspectRatio,
  priority = false,
  hoverZoom = false,
  overlay = null,
  rootMargin = '200px 0px',
  className,
  imgClassName,
  fallbackText = 'Image unavailable',
  onLoad,
  onError,
  ...props
}) {
  const containerRef = React.useRef(null);
  const [shouldLoad, setShouldLoad] = React.useState(
    () => Boolean(priority) || typeof IntersectionObserver !== 'function'
  );
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setIsLoaded(false);
    setHasError(false);

    if (priority || typeof IntersectionObserver !== 'function') {
      setShouldLoad(true);
      return undefined;
    }

    const node = containerRef.current;
    if (!node) return undefined;

    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          if (active) {
            setShouldLoad(true);
          }
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [src, srcSet, priority, rootMargin]);

  const handleLoad = (event) => {
    setIsLoaded(true);
    onLoad?.(event);
  };

  const handleError = (event) => {
    setHasError(true);
    onError?.(event);
  };

  const computedStyle = React.useMemo(() => {
    if (aspectRatio) return { aspectRatio };
    if (width && height) return { aspectRatio: `${width} / ${height}` };
    return undefined;
  }, [aspectRatio, width, height]);

  return (
    <div
      ref={containerRef}
      style={computedStyle}
      className={cn(
        'group relative overflow-hidden border border-surface-border bg-surface-canvas',
        className
      )}
    >
      {!isLoaded && !hasError ? (
        <Skeleton
          aria-hidden="true"
          className="absolute inset-0 h-full w-full rounded-none"
        />
      ) : null}

      {hasError ? (
        <div
          role="img"
          aria-label={alt || fallbackText}
          className="flex h-full min-h-[8rem] w-full flex-col items-center justify-center gap-2 bg-surface-canvas p-4 text-center text-xs text-ink-muted"
        >
          <ImageOff className="h-5 w-5 text-ink-muted" aria-hidden="true" />
          <span>{fallbackText}</span>
        </div>
      ) : (
        <img
          src={shouldLoad ? src : undefined}
          srcSet={shouldLoad ? srcSet : undefined}
          sizes={shouldLoad ? sizes : undefined}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            'block h-full w-full object-cover transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isLoaded ? 'opacity-100' : 'opacity-0',
            hoverZoom && 'group-hover:scale-105',
            imgClassName
          )}
          {...props}
        />
      )}

      {overlay || hoverZoom ? (
        <div
          aria-hidden={!overlay}
          className={cn(
            'pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-navy-950/75 via-navy-950/20 to-transparent p-4 text-white opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100',
            !overlay && 'from-navy-950/35 via-transparent'
          )}
        >
          {overlay}
        </div>
      ) : null}
    </div>
  );
}
