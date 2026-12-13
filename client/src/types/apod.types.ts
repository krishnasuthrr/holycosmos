export type ApodMediaType = 'image' | 'video' | (string & {});

export interface ApodItem {
  date: string;
  post_id: number;
  title: string;
  media_type: ApodMediaType;
  explanation: string;
  credit: string;
  copyright?: string | undefined;
  alt: string;
  url: string;
  hdurl?: string | undefined;
}

export interface ApodApiEnvelope {
  ok: boolean;
  statusCode: number;
  data: ApodItem[];
}

export interface ApodContextValue {
  items: ApodItem[];
  featuredItem: ApodItem | null;
  galleryItems: ApodItem[];
  loading: boolean;
  error: string | null;
  retry: () => void;
  getItemByPostId: (postId: string | undefined) => ApodItem | undefined;
}
