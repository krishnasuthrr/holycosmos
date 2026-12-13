import { Link } from 'react-router-dom';
import type { ApodItem } from '../types/apod.types';
import { formatApodDate } from '../utils/apod.utils';
import { ImageLoader } from './ImageLoader';

interface FeaturedApodProps {
  item: ApodItem;
}

export function FeaturedApod({ item }: FeaturedApodProps) {
  return (
    <section aria-labelledby="featured-apod-heading" className="mb-14 sm:mb-16">
      <Link
        to={`/gallery/${item.post_id}`}
        className="group relative block overflow-hidden rounded-2xl border border-white/[0.09] bg-[#090f1f]/80 shadow-[0_24px_80px_-24px_rgba(34,211,238,0.14)] transition duration-300 hover:border-cyan-300/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative flex items-center justify-center bg-[#050812] lg:col-span-7 xl:col-span-8">
            <ImageLoader
              src={item.hdurl}
              alt={item.alt || item.title}
              mediaType={item.media_type}
              externalUrl={item.url}
              loadingMode="eager"
              minHeightClass="min-h-[280px] sm:min-h-[380px] w-full"
              className="w-full"
              imgClassName="mx-auto block max-h-[68vh] w-full object-contain transition-transform duration-500 group-hover:scale-[1.01]"
            />
          </div>

          <div className="flex flex-col justify-between gap-6 border-t border-white/[0.07] p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l xl:col-span-4 xl:p-10">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-medium tracking-wide text-cyan-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
                  Latest APOD
                </span>
                <time
                  dateTime={item.date}
                  className="text-xs font-medium uppercase tracking-widest text-slate-400"
                >
                  {formatApodDate(item.date, 'long')}
                </time>
              </div>

              <h2
                id="featured-apod-heading"
                className="font-display text-2xl font-semibold leading-tight tracking-tight text-white transition-colors group-hover:text-cyan-100 sm:text-3xl"
              >
                {item.title}
              </h2>

              {item.alt ? (
                <p className="text-sm leading-relaxed text-slate-300/90 sm:text-base">
                  {item.alt}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] pt-5">
              <span className="text-xs uppercase tracking-wider text-slate-400">
                NASA Archive #{item.post_id}
              </span>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-cyan-200 transition-transform duration-200 group-hover:translate-x-1">
                Inspect capture
                <span aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}
