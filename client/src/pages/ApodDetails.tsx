import { useCallback, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ImageLightbox } from '../components/ImageLightbox';
import { ImageLoader } from '../components/ImageLoader';
import { StatusMessageState } from '../components/StatusState';
import { useApod } from '../context/ApodContext';
import {
  formatApodDate,
  isRenderableImage,
  normalizeExternalUrl,
} from '../utils/apod.utils';
import {
  extractPlainText,
  sanitizeExplanationHtml,
  sanitizeMetadataHtml,
} from '../utils/sanitize';

export function ApodDetails() {
  const { postId } = useParams<{ postId: string }>();
  const { loading, error, retry, getItemByPostId } = useApod();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const item = getItemByPostId(postId);
  const currentSrc = item?.hdurl ?? null;
  const isImageLoaded = Boolean(currentSrc && loadedSrc === currentSrc);
  const canPreviewImage = Boolean(item && isRenderableImage(item) && isImageLoaded);
  const isPreviewOpen = Boolean(currentSrc && previewSrc === currentSrc);

  const handleImageLoaded = useCallback(() => {
    if (currentSrc) {
      setLoadedSrc(currentSrc);
    }
  }, [currentSrc]);

  const sanitizedExplanation = useMemo(
    () => (item ? sanitizeExplanationHtml(item.explanation) : ''),
    [item],
  );

  const sanitizedCredit = useMemo(
    () => (item ? sanitizeMetadataHtml(item.credit) : ''),
    [item],
  );

  const sanitizedCopyright = useMemo(
    () => (item ? sanitizeMetadataHtml(item.copyright) : ''),
    [item],
  );

  const isCreditEqualToCopyright = useMemo(() => {
    if (!sanitizedCredit || !sanitizedCopyright) {
      return false;
    }
    return (
      extractPlainText(sanitizedCredit).toLowerCase() ===
      extractPlainText(sanitizedCopyright).toLowerCase()
    );
  }, [sanitizedCredit, sanitizedCopyright]);

  const safeNasaUrl = item ? normalizeExternalUrl(item.url) : null;

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div
          role="status"
          aria-live="polite"
          className="space-y-8"
        >
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/25 border-t-cyan-300" />
            <span>Loading cosmic observation details…</span>
          </div>
          <div className="cosmic-skeleton h-[420px] w-full rounded-2xl border border-white/[0.07]" />
          <div className="space-y-4">
            <div className="cosmic-skeleton h-9 w-2/3 rounded-md" />
            <div className="cosmic-skeleton h-4 w-40 rounded-md" />
            <div className="cosmic-skeleton h-28 w-full rounded-md" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <StatusMessageState
          variant="error"
          title="Unable to Load Observation"
          message={error}
          onRetry={retry}
          backTo="/gallery"
          backLabel="Back to Gallery"
        />
      </section>
    );
  }

  if (!item) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <StatusMessageState
          variant="not-found"
          title="Observation Not Found"
          message={`We couldn't find an Astronomy Picture of the Day entry matching ID "${postId ?? ''}". It may have cycled out of the latest 10 observations.`}
          backTo="/gallery"
          backLabel="Back to Gallery"
        />
      </section>
    );
  }

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/gallery"
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-300/35 hover:bg-white/[0.07] hover:text-white sm:text-sm"
        >
          <span aria-hidden="true">←</span>
          Back to Gallery
        </Link>

        <div className="flex items-center gap-2.5 text-xs uppercase tracking-widest text-slate-400">
          <span>APOD #{item.post_id}</span>
          {item.media_type && item.media_type.toLowerCase() !== 'image' ? (
            <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
              {item.media_type}
            </span>
          ) : null}
        </div>
      </div>

      {/* Primary Visual Stage */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#050812] p-2 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.9)] sm:p-4">
        <div className="group relative overflow-hidden rounded-xl">
          <ImageLoader
            src={item.hdurl}
            alt={item.alt || item.title}
            mediaType={item.media_type}
            externalUrl={item.url}
            showExternalAction={true}
            loadingMode="eager"
            minHeightClass="min-h-[300px] sm:min-h-[420px]"
            className="rounded-xl"
            imgClassName={`mx-auto block max-h-[78vh] w-auto max-w-full rounded-xl object-contain transition duration-300 ${
              canPreviewImage ? 'group-hover:brightness-[1.06]' : ''
            }`}
            onLoadSuccess={handleImageLoaded}
          />
          {canPreviewImage ? (
            <button
              type="button"
              onClick={() => setPreviewSrc(currentSrc)}
              aria-label={`Open full-screen preview of ${item.title}`}
              className="absolute inset-0 cursor-zoom-in rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050812]/80 px-3 py-1.5 text-xs font-medium text-slate-100 opacity-0 shadow-lg backdrop-blur-md transition duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="h-3.5 w-3.5 text-cyan-300"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61ZM10.5 7.5v6m-3-3h6"
                  />
                </svg>
                Inspect
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {item.hdurl && canPreviewImage ? (
        <ImageLightbox
          isOpen={isPreviewOpen}
          src={item.hdurl}
          alt={item.alt || item.title}
          title={item.title}
          date={formatApodDate(item.date, 'long')}
          onClose={() => setPreviewSrc(null)}
        />
      ) : null}

      {/* Title & Date */}
      <header className="mt-8 border-b border-white/[0.08] pb-6 sm:mt-10">
        <time
          dateTime={item.date}
          className="inline-block text-xs font-medium uppercase tracking-[0.2em] text-cyan-300/85"
        >
          {formatApodDate(item.date, 'long')}
        </time>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
          {item.title}
        </h1>
      </header>

      {/* Explanation & Metadata */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <section aria-labelledby="explanation-heading" className="lg:col-span-8">
          <h2
            id="explanation-heading"
            className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400"
          >
            Explanation
          </h2>

          {sanitizedExplanation ? (
            <div
              className="apod-prose"
              dangerouslySetInnerHTML={{ __html: sanitizedExplanation }}
            />
          ) : (
            <p className="text-sm text-slate-400">
              No detailed explanation was provided for this entry.
            </p>
          )}
        </section>

        <aside aria-label="Attribution and Source" className="space-y-6 lg:col-span-4">
          <div className="space-y-5 rounded-xl border border-white/[0.08] bg-[#0a1020]/75 p-5 sm:p-6">
            {sanitizedCredit && sanitizedCopyright && isCreditEqualToCopyright ? (
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Credit &amp; Copyright
                </h3>
                <div
                  className="apod-meta-prose mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm"
                  dangerouslySetInnerHTML={{ __html: sanitizedCredit }}
                />
              </div>
            ) : (
              <>
                {sanitizedCredit ? (
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Image Credit
                    </h3>
                    <div
                      className="apod-meta-prose mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm"
                      dangerouslySetInnerHTML={{ __html: sanitizedCredit }}
                    />
                  </div>
                ) : null}

                {sanitizedCopyright ? (
                  <div className={sanitizedCredit ? 'border-t border-white/[0.07] pt-4' : ''}>
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Copyright
                    </h3>
                    <div
                      className="apod-meta-prose mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm"
                      dangerouslySetInnerHTML={{ __html: sanitizedCopyright }}
                    />
                  </div>
                ) : null}
              </>
            )}

            {!sanitizedCredit && !sanitizedCopyright ? (
              <p className="text-xs text-slate-400">
                No attribution metadata provided by NASA for this entry.
              </p>
            ) : null}

            {safeNasaUrl ? (
              <div className="border-t border-white/[0.07] pt-4">
                <a
                  href={safeNasaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-medium text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {item.media_type.trim().toLowerCase() === 'video'
                    ? 'Watch Video on NASA'
                    : 'View Original NASA Page'}
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </article>
  );
}
