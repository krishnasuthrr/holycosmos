export type ApodMediaType = 'image' | 'video' | (string & {});

export interface ApodItem {
  date: string;
  post_id: number;
  title: string;
  media_type: ApodMediaType;
  explanation: string;
  credit: string;
  copyright?: string | undefined; // often omitted for public-domain APODs
  alt: string;
  url: string;
  hdurl?: string | undefined; // occasionally omitted on video/embed entries
}

export interface RawApodItem extends ApodItem {
  permalink: string;
  basic_html: string;
  basic_html_url: string;
}

function cleanApodResponse(rawItems: readonly RawApodItem[]): ApodItem[] {
  const result = new Array<ApodItem>(rawItems.length);
  let i = 0;

  for (const item of rawItems) {
    result[i++] = {
      date: item.date,
      post_id: item.post_id,
      title: item.title,
      media_type: item.media_type,
      explanation: item.explanation,
      credit: item.credit,
      copyright: item.copyright,
      alt: item.alt,
      url: item.url,
      hdurl: item.hdurl,
    };
  }

  return result;
}

const APOD_FETCH_TIMEOUT_MS = 10_000;

export class ApodUpstreamError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApodUpstreamError";
    this.statusCode = statusCode;
  }
}

export async function getAPOD(): Promise<ApodItem[]> {
  const page = 1;
  const pageLimit = 10;
  const endpoint = `https://science.nasa.gov/wp-json/wp/v2/apod-basic?page=${page}&per_page=${pageLimit}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      signal: AbortSignal.timeout(APOD_FETCH_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new ApodUpstreamError("NASA APOD upstream request timed out", 504, {
        cause: error,
      });
    }

    throw new ApodUpstreamError("Failed to reach NASA APOD upstream API", 502, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new ApodUpstreamError(
      `NASA APOD upstream responded with status ${response.status}`,
      502,
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch (error) {
    throw new ApodUpstreamError(
      "Invalid JSON received from NASA APOD upstream",
      502,
      { cause: error },
    );
  }

  if (!Array.isArray(data)) {
    throw new ApodUpstreamError(
      "Unexpected payload shape from NASA APOD upstream",
      502,
    );
  }

  return cleanApodResponse(data as RawApodItem[]);
}

export function isApodItem(value: unknown): value is ApodItem {
  if (typeof value !== "object" || value === null) return false;

  const obj = value as Record<string, unknown>;

  return (
    typeof obj.date === "string" &&
    typeof obj.post_id === "number" &&
    typeof obj.title === "string" &&
    typeof obj.media_type === "string" &&
    typeof obj.explanation === "string" &&
    typeof obj.credit === "string" &&
    typeof obj.copyright === "string" &&
    typeof obj.alt === "string" &&
    typeof obj.url === "string" &&
    typeof obj.hdurl === "string"
  );
}