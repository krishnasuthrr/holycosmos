import { Link } from 'react-router-dom';
import type { ApodItem } from '../types/apod.types';
import { formatApodDate } from '../utils/apod.utils';
import { ImageLoader } from './ImageLoader';

interface ApodCardProps {
  item: ApodItem;
}

export function ApodCard({ item }: ApodCardProps) {
  const isVideo = item.media_type.trim().toLowerCase() === 'video';

  return (
    <article className="mb-6 break-inside-avoid">
      <Link
        to={`/gallery/${item.post_id}`}
        className="group block overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a1020]/75 transition duration-300 hover:-translate-y-0.5 hover:border-indigo-300/30 hover:shadow-[0_18px_45px_-20px_rgba(99,102,241,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
      >
        <div className="relative overflow-hidden bg-[#050812]">
          <ImageLoader
            src={item.hdurl}
            alt={item.alt || item.title}
            mediaType={item.media_type}
            externalUrl={item.url}
            minHeightClass="min-h-[210px]"
            imgClassName="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.02]"
          />
          {isVideo ? (
            <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#04060d]/80 px-2.5 py-1 text-[11px] font-medium tracking-wide text-cyan-200 backdrop-blur-md">
              <span aria-hidden="true">▶</span>
              Video
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5 border-t border-white/[0.06] px-4 py-3.5 sm:px-5 sm:py-4">
          <time
            dateTime={item.date}
            className="block text-[11px] font-medium uppercase tracking-widest text-slate-400"
          >
            {formatApodDate(item.date, 'medium')}
          </time>
          <h3 className="font-display text-base font-medium leading-snug text-slate-100 transition-colors group-hover:text-cyan-100 sm:text-lg">
            {item.title}
          </h3>
        </div>
      </Link>
    </article>
  );
}
