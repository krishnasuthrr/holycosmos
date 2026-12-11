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

export async function getAPOD() {

    const page: number = 1
    const pageLimit: number = 10

    // default: Promise<unknown>
    const response = await fetch(`https://science.nasa.gov/wp-json/wp/v2/apod-basic?page=${page}&per_page=${pageLimit}`)

    const data = (await response.json()) as RawApodItem[]

    return cleanApodResponse(data)
}