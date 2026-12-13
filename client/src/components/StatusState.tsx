import { Link } from 'react-router-dom';

export function GalleryLoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading cosmic imagery"
      className="space-y-12"
    >
      <div className="flex items-center gap-3 text-sm text-slate-300">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/25 border-t-cyan-300" />
        <span>Receiving latest NASA Astronomy Pictures of the Day…</span>
      </div>

      {/* Featured skeleton */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#090f1f]/60">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="cosmic-skeleton h-72 sm:h-96 lg:col-span-8" />
          <div className="space-y-4 p-8 lg:col-span-4">
            <div className="cosmic-skeleton h-5 w-28 rounded-full" />
            <div className="cosmic-skeleton h-8 w-3/4 rounded-md" />
            <div className="cosmic-skeleton h-4 w-full rounded-md" />
            <div className="cosmic-skeleton h-4 w-5/6 rounded-md" />
          </div>
        </div>
      </div>

      {/* Masonry card skeletons */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[260, 320, 240, 290, 250, 300].map((height, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a1020]/60"
          >
            <div className="cosmic-skeleton w-full" style={{ height: `${height}px` }} />
            <div className="space-y-2 p-4">
              <div className="cosmic-skeleton h-3 w-24 rounded" />
              <div className="cosmic-skeleton h-5 w-4/5 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatusMessageState({
  title,
  message,
  onRetry,
  backTo,
  backLabel = 'Return to Gallery',
  variant = 'error',
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  backTo?: string;
  backLabel?: string;
  variant?: 'error' | 'empty' | 'not-found';
}) {
  const accentRing =
    variant === 'error'
      ? 'border-rose-400/25 bg-rose-500/10 text-rose-200'
      : 'border-indigo-400/25 bg-indigo-500/10 text-indigo-200';

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-white/[0.08] bg-[#090f1f]/80 px-6 py-12 text-center shadow-2xl">
      <div
        className={`mb-5 flex h-12 w-12 items-center justify-center rounded-full border ${accentRing}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-5 w-5"
        >
          {variant === 'error' ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m0 3.75h.008v.008H12v-.008ZM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          )}
        </svg>
      </div>

      <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">{title}</h2>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-300/85 sm:text-base">{message}</p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Try Again
          </button>
        ) : null}

        {backTo ? (
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-white/30 hover:bg-white/[0.08]"
          >
            {backLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
