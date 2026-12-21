import { useEffect, useRef, useState } from 'react';
import { isLikelyImageUrl, isSafeHttpUrl, normalizeExternalUrl } from '../utils/apod.utils';

interface ImageLoaderProps {
  src?: string | undefined;
  alt: string;
  mediaType: string;
  externalUrl?: string | undefined;
  showExternalAction?: boolean;
  className?: string;
  imgClassName?: string;
  minHeightClass?: string;
  loadingMode?: 'eager' | 'lazy';
  onLoadSuccess?: (() => void) | undefined;
}

interface ImageSurfaceProps {
  src: string;
  alt: string;
  externalUrl?: string | undefined;
  showExternalAction: boolean;
  className: string;
  imgClassName: string;
  minHeightClass: string;
  loadingMode: 'eager' | 'lazy';
  onLoadSuccess?: (() => void) | undefined;
}

function MediaUnavailableFallback({
  title,
  description,
  externalUrl,
  showExternalAction,
  minHeightClass,
  className,
}: {
  title: string;
  description: string;
  externalUrl?: string | undefined;
  showExternalAction: boolean;
  minHeightClass: string;
  className: string;
}) {
  const safeExternalUrl = normalizeExternalUrl(externalUrl);

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 bg-[#080e1d]/90 px-6 py-10 text-center ${minHeightClass} ${className}`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
          />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-display text-sm font-medium text-slate-200">{title}</p>
        <p className="max-w-xs text-xs leading-relaxed text-slate-400">{description}</p>
      </div>
      {showExternalAction && safeExternalUrl ? (
        <a
          href={safeExternalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-medium text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-500/20"
        >
          View on NASA
          <span aria-hidden="true">↗</span>
        </a>
      ) : null}
    </div>
  );
}

function ImageSurface({
  src,
  alt,
  externalUrl,
  showExternalAction,
  className,
  imgClassName,
  minHeightClass,
  loadingMode,
  onLoadSuccess,
}: ImageSurfaceProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setStatus('loaded');
      onLoadSuccess?.();
    }
  }, [src, onLoadSuccess]);

  if (status === 'error') {
    return (
      <MediaUnavailableFallback
        title="Image Unavailable"
        description="This cosmic capture could not be loaded from NASA's media servers."
        externalUrl={externalUrl}
        showExternalAction={showExternalAction}
        minHeightClass={minHeightClass}
        className={className}
      />
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#070c18] ${
        status === 'loading' ? minHeightClass : ''
      } ${className}`}
    >
      {status === 'loading' ? (
        <div
          aria-hidden="true"
          className="cosmic-skeleton absolute inset-0 flex items-center justify-center"
        >
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-300/20 border-t-cyan-300/80" />
        </div>
      ) : null}

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loadingMode}
        decoding="async"
        onLoad={() => {
          setStatus('loaded');
          onLoadSuccess?.();
        }}
        onError={() => setStatus('error')}
        className={`transition-opacity duration-500 ${
          status === 'loaded' ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  );
}

export function ImageLoader({
  src,
  alt,
  mediaType,
  externalUrl,
  showExternalAction = false,
  className = '',
  imgClassName = 'block w-full h-auto',
  minHeightClass = 'min-h-[220px]',
  loadingMode = 'lazy',
  onLoadSuccess,
}: ImageLoaderProps) {
  const normalizedMediaType = mediaType.trim().toLowerCase();
  const hasUsableImage =
    isSafeHttpUrl(src) &&
    (normalizedMediaType === 'image' || isLikelyImageUrl(src));

  if (!hasUsableImage) {
    if (normalizedMediaType !== 'image') {
      return (
        <MediaUnavailableFallback
          title={
            normalizedMediaType === 'video'
              ? 'Video / Interactive Entry'
              : `Unsupported Media (${mediaType})`
          }
          description={
            showExternalAction
              ? 'This Astronomy Picture of the Day is not a static image. View the original NASA entry to experience it.'
              : 'This entry features non-image media. Open details to learn more.'
          }
          externalUrl={externalUrl}
          showExternalAction={showExternalAction}
          minHeightClass={minHeightClass}
          className={className}
        />
      );
    }

    return (
      <MediaUnavailableFallback
        title="High-Resolution Image Missing"
        description="No direct image URL was provided for this APOD entry."
        externalUrl={externalUrl}
        showExternalAction={showExternalAction}
        minHeightClass={minHeightClass}
        className={className}
      />
    );
  }

  return (
    <ImageSurface
      key={src}
      src={src}
      alt={alt}
      externalUrl={externalUrl}
      showExternalAction={showExternalAction}
      className={className}
      imgClassName={imgClassName}
      minHeightClass={minHeightClass}
      loadingMode={loadingMode}
      onLoadSuccess={onLoadSuccess}
    />
  );
}
