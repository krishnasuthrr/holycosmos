import { ApodCard } from '../components/ApodCard';
import { FeaturedApod } from '../components/FeaturedApod';
import { GalleryLoadingState, StatusMessageState } from '../components/StatusState';
import { useApod } from '../context/ApodContext';

export function Gallery() {
  const { items, featuredItem, galleryItems, loading, error, retry } = useApod();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="mb-10 flex flex-col gap-3 border-b border-white/[0.07] pb-8 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300/80">
            NASA APOD Archive
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Cosmic Gallery
          </h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-slate-400 sm:text-right">
          The newest deep-space capture highlighted alongside recent astronomical
          observations, preserved in their natural proportions.
        </p>
      </header>

      {loading ? <GalleryLoadingState /> : null}

      {!loading && error ? (
        <StatusMessageState
          variant="error"
          title="Unable to Load Cosmic Imagery"
          message={error}
          onRetry={retry}
        />
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <StatusMessageState
          variant="empty"
          title="No Observations Available"
          message="The archive returned an empty collection of APOD entries right now. Please try refreshing."
          onRetry={retry}
        />
      ) : null}

      {!loading && !error && featuredItem ? (
        <>
          <FeaturedApod item={featuredItem} />

          {galleryItems.length > 0 ? (
            <section aria-labelledby="archive-grid-heading">
              <div className="mb-6 flex items-baseline justify-between">
                <h2
                  id="archive-grid-heading"
                  className="font-display text-xl font-medium tracking-tight text-slate-100 sm:text-2xl"
                >
                  Recent Captures
                </h2>
                <span className="text-xs font-medium uppercase tracking-widest text-slate-400">
                  {galleryItems.length} {galleryItems.length === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>

              <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
                {galleryItems.map((item) => (
                  <ApodCard key={item.post_id} item={item} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
