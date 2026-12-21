import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { isSafeHttpUrl } from '../utils/apod.utils';

interface ImageLightboxProps {
  isOpen: boolean;
  src: string;
  alt: string;
  title: string;
  date?: string;
  onClose: () => void;
}

interface Offset {
  x: number;
  y: number;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.5;
const DOUBLE_CLICK_ZOOM = 2.5;
const DRAG_CLICK_THRESHOLD_PX = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function buildDownloadFilename(title: string, src: string, date?: string): string {
  const safeSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  let ext = 'jpg';
  try {
    const pathname = new URL(src).pathname;
    const match = /\.(avif|gif|jpe?g|png|webp|svg)$/i.exec(pathname);
    if (match?.[1]) {
      ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    }
  } catch {
    // Fallback to jpg
  }

  const prefix = date ? `apod-${date}` : 'apod';
  const namePart = safeSlug ? `${prefix}-${safeSlug}` : prefix;
  return `${namePart}.${ext}`;
}

export function ImageLightbox({
  isOpen,
  src,
  alt,
  title,
  date,
  onClose,
}: ImageLightboxProps) {
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [downloadState, setDownloadState] = useState<
    'idle' | 'downloading' | 'fallback' | 'error'
  >('idle');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const suppressBackdropClickRef = useRef(false);

  const clampOffset = useCallback((next: Offset, scale: number): Offset => {
    if (scale <= MIN_ZOOM) {
      return { x: 0, y: 0 };
    }

    const container = containerRef.current;
    const img = imageRef.current;
    if (!container || !img) {
      return next;
    }

    const containerRect = container.getBoundingClientRect();
    const baseWidth = img.offsetWidth || containerRect.width;
    const baseHeight = img.offsetHeight || containerRect.height;

    const scaledWidth = baseWidth * scale;
    const scaledHeight = baseHeight * scale;

    const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
    const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

    return {
      x: clamp(next.x, -maxX, maxX),
      y: clamp(next.y, -maxY, maxY),
    };
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = clamp(Number(nextZoomRaw.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      setZoom(nextZoom);
      setOffset((prev) => clampOffset(prev, nextZoom));
    },
    [clampOffset],
  );

  const handleZoomIn = useCallback(() => {
    applyZoom(zoom + ZOOM_STEP);
  }, [applyZoom, zoom]);

  const handleZoomOut = useCallback(() => {
    applyZoom(zoom - ZOOM_STEP);
  }, [applyZoom, zoom]);

  const handleResetZoom = useCallback(() => {
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset state whenever the lightbox opens or the image changes
  useEffect(() => {
    if (isOpen) {
      setZoom(MIN_ZOOM);
      setOffset({ x: 0, y: 0 });
      setIsDragging(false);
      setDownloadState('idle');
    }
  }, [isOpen, src]);

  // Clear transient download status notice after a few seconds
  useEffect(() => {
    if (downloadState === 'fallback' || downloadState === 'error') {
      const timer = window.setTimeout(() => setDownloadState('idle'), 3500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [downloadState]);

  // Lock body scroll and handle keyboard shortcuts while open
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        handleResetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, handleZoomIn, handleZoomOut, handleResetZoom]);

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.3 : -0.3;
    applyZoom(zoom + delta);
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLImageElement>) => {
    event.stopPropagation();
    if (zoom > MIN_ZOOM) {
      handleResetZoom();
    } else {
      applyZoom(DOUBLE_CLICK_ZOOM);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (event.button !== 0 || zoom <= MIN_ZOOM) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLImageElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > DRAG_CLICK_THRESHOLD_PX) {
      drag.moved = true;
    }

    setOffset(clampOffset({ x: drag.originX + dx, y: drag.originY + dy }, zoom));
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLImageElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    if (drag.moved) {
      suppressBackdropClickRef.current = true;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressBackdropClickRef.current) {
      suppressBackdropClickRef.current = false;
      return;
    }
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const handleDownload = async () => {
    if (!isSafeHttpUrl(src) || downloadState === 'downloading') {
      return;
    }

    setDownloadState('downloading');
    const filename = buildDownloadFilename(title, src, date);

    try {
      const response = await fetch(src, { mode: 'cors' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setDownloadState('idle');
    } catch {
      // Cross-origin servers without CORS headers block fetch(); open in a new tab as fallback
      const opened = window.open(src, '_blank', 'noopener,noreferrer');
      setDownloadState(opened ? 'fallback' : 'error');
    }
  };

  if (!isOpen) {
    return null;
  }

  const cursorClass =
    zoom <= MIN_ZOOM
      ? 'cursor-zoom-in'
      : isDragging
        ? 'cursor-grabbing'
        : 'cursor-grab';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image preview: ${title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#03050a]/95 backdrop-blur-md"
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-medium text-white sm:text-base">
            {title}
          </p>
          {date ? (
            <p className="text-[11px] uppercase tracking-[0.16em] text-cyan-300/75">
              {date}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-200 transition hover:border-cyan-300/40 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-4 w-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Zoom & Pan Viewport */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onClick={handleBackdropClick}
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 select-none sm:p-8"
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          draggable={false}
          onDoubleClick={handleDoubleClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
          }}
          className={`max-h-full max-w-full rounded-lg object-contain shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] will-change-transform ${
            isDragging ? '' : 'transition-transform duration-150 ease-out'
          } ${cursorClass}`}
        />

        {downloadState === 'fallback' ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 rounded-full border border-cyan-400/25 bg-[#080d1a]/90 px-3.5 py-1.5 text-xs text-cyan-100 shadow-lg backdrop-blur-md"
          >
            Opened in a new tab — save image from your browser
          </div>
        ) : null}

        {downloadState === 'error' ? (
          <div
            role="alert"
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 rounded-full border border-rose-400/30 bg-[#1a0b12]/90 px-3.5 py-1.5 text-xs text-rose-200 shadow-lg backdrop-blur-md"
          >
            Could not download image
          </div>
        ) : null}
      </div>

      {/* Bottom Floating Controls */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4 sm:bottom-6">
        <div
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#080d1a]/88 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-md"
          role="toolbar"
          aria-label="Image preview controls"
        >
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out (-)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-4 w-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleResetZoom}
            disabled={zoom <= MIN_ZOOM}
            title="Reset zoom (0)"
            aria-label={`Zoom level ${Math.round(zoom * 100)}%. Click to reset.`}
            className="min-w-[3.25rem] rounded-full px-2 py-1 text-center text-xs font-medium tabular-nums text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-75 disabled:hover:bg-transparent"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in (+)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-4 w-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
          </button>

          <span aria-hidden="true" className="mx-1 h-5 w-px bg-white/12" />

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloadState === 'downloading'}
            aria-label="Download image"
            title="Download image"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/12 px-3 text-xs font-medium text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-500/22 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-wait disabled:opacity-65"
          >
            {downloadState === 'downloading' ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-200" />
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-3.5 w-3.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                />
              </svg>
            )}
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
