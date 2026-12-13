import type { ApodItem } from '../types/apod.types';

const NASA_BASE_URL = 'https://science.nasa.gov';

/**
 * Validates that a URL uses an explicit http or https scheme.
 */
export function isSafeHttpUrl(rawUrl: string | undefined): rawUrl is string {
  if (!rawUrl || !rawUrl.trim()) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Resolves a NASA-relative or full URL to a safe http/https URL if possible.
 */
export function normalizeExternalUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) {
    return null;
  }

  const trimmed = rawUrl.trim();
  const candidate =
    trimmed.startsWith('/') && !trimmed.startsWith('//')
      ? `${NASA_BASE_URL}${trimmed}`
      : trimmed;

  return isSafeHttpUrl(candidate) ? candidate : null;
}

/**
 * Checks whether a URL is likely a direct raster image (useful when video APODs include a still-frame hdurl).
 */
export function isLikelyImageUrl(rawUrl: string | undefined): rawUrl is string {
  if (!isSafeHttpUrl(rawUrl)) {
    return false;
  }

  try {
    const { pathname } = new URL(rawUrl);
    return /\.(avif|gif|jpe?g|png|webp|svg)$/i.test(pathname);
  } catch {
    return false;
  }
}

/**
 * Checks whether an APOD entry has a renderable image or still-frame preview URL.
 */
export function isRenderableImage(item: ApodItem): boolean {
  if (!isSafeHttpUrl(item.hdurl)) {
    return false;
  }

  return item.media_type.toLowerCase() === 'image' || isLikelyImageUrl(item.hdurl);
}

/**
 * Parses an APOD YYYY-MM-DD (or ISO) date string into a UTC timestamp for sorting.
 */
export function parseApodDate(dateStr: string): number {
  if (!dateStr) {
    return Number.NEGATIVE_INFINITY;
  }

  const trimmed = dateStr.trim();
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    return Date.UTC(year, month, day);
  }

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed;
}

/**
 * Returns a new array sorted from newest publication date to oldest.
 */
export function sortApodsByDateDesc(items: readonly ApodItem[]): ApodItem[] {
  return [...items].sort((a, b) => {
    const diff = parseApodDate(b.date) - parseApodDate(a.date);
    if (diff !== 0) {
      return diff;
    }
    return b.post_id - a.post_id;
  });
}

/**
 * Formats an APOD date string in UTC so timezone offsets do not shift the calendar day.
 */
export function formatApodDate(
  dateStr: string,
  style: 'long' | 'medium' = 'medium',
): string {
  const timestamp = parseApodDate(dateStr);
  if (!Number.isFinite(timestamp)) {
    return dateStr || 'Date unavailable';
  }

  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
  }).format(new Date(timestamp));
}
