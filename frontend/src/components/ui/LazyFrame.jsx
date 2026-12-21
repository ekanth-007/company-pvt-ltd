import * as React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

/**
 * Reusable visibility-triggered lazy wrapper for `<iframe>` and `<video>` elements.
 * Reserves aspect-ratio dimensions to prevent layout shift and displays a skeleton placeholder until ready.
 */
export function LazyFrame({
  type = 'iframe',
  src,
  title,
  aspectRatio = '16 / 9',
  eager = false,
  rootMargin = '200px 0px',
  poster,
  captionsSrc,
  captionsLang = 'en',
  captionsLabel = 'English captions',
  controls = true,
  muted = false,
  loop = false,
  playsInline = true,
  className,
  mediaClassName,
  onLoad,
  ...props
}) {
  const containerRef = React.useRef(null);
  const [shouldLoad, setShouldLoad] = React.useState(
    () => Boolean(eager) || typeof IntersectionObserver !== 'function'
  );
  const [isLoaded, setIsLoaded] = React.useState(false);

  React.useEffect(() => {
    setIsLoaded(false);

    if (eager || typeof IntersectionObserver !== 'function') {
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
  }, [src, eager, rootMargin]);

  const handleReady = (event) => {
    setIsLoaded(true);
    onLoad?.(event);
  };

  return (
    <div
      ref={containerRef}
      style={aspectRatio ? { aspectRatio } : undefined}
      className={cn(
        'relative overflow-hidden border border-surface-border bg-surface-canvas',
        className
      )}
    >
      {!isLoaded ? (
        <Skeleton
          aria-label={`Loading ${title || type}`}
          className="absolute inset-0 h-full w-full rounded-none"
        />
      ) : null}

      {shouldLoad && type === 'video' ? (
        <video
          src={src}
          title={title}
          poster={poster}
          controls={controls}
          muted={muted}
          loop={loop}
          playsInline={playsInline}
          preload="metadata"
          onLoadedData={handleReady}
          className={cn(
            'relative z-10 block h-full w-full object-cover transition-opacity duration-300',
            isLoaded ? 'opacity-100' : 'opacity-0',
            mediaClassName
          )}
          {...props}
        >
          <track
            kind="captions"
            src={captionsSrc || undefined}
            srcLang={captionsLang}
            label={captionsLabel}
          />
        </video>
      ) : null}

      {shouldLoad && type !== 'video' ? (
        <iframe
          src={src}
          title={title}
          loading={eager ? 'eager' : 'lazy'}
          onLoad={handleReady}
          className={cn(
            'relative z-10 block h-full w-full transition-opacity duration-300',
            isLoaded ? 'opacity-100' : 'opacity-0',
            mediaClassName
          )}
          {...props}
        />
      ) : null}
    </div>
  );
}
