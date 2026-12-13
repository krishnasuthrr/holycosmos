import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchApodItems, getApodErrorMessage } from '../services/apod.service';
import type { ApodContextValue, ApodItem } from '../types/apod.types';

const ApodContext = createContext<ApodContextValue | undefined>(undefined);

let sharedFetchPromise: Promise<ApodItem[]> | null = null;

function loadApodOnce(forceRefresh = false): Promise<ApodItem[]> {
  if (!sharedFetchPromise || forceRefresh) {
    sharedFetchPromise = fetchApodItems().catch((err) => {
      sharedFetchPromise = null;
      throw err;
    });
  }
  return sharedFetchPromise;
}

export function ApodProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ApodItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const isRetry = attempt > 0;

    loadApodOnce(isRetry)
      .then((data) => {
        if (!active) return;
        setItems(data);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(getApodErrorMessage(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((prev) => prev + 1);
  }, []);

  const getItemByPostId = useCallback(
    (postId: string | undefined): ApodItem | undefined => {
      if (!postId) return undefined;
      const numericId = Number(postId);
      if (!Number.isInteger(numericId)) return undefined;
      return items.find((item) => item.post_id === numericId);
    },
    [items],
  );

  const featuredItem = items[0] ?? null;
  const galleryItems = useMemo(() => items.slice(1), [items]);

  const value = useMemo<ApodContextValue>(
    () => ({
      items,
      featuredItem,
      galleryItems,
      loading,
      error,
      retry,
      getItemByPostId,
    }),
    [items, featuredItem, galleryItems, loading, error, retry, getItemByPostId],
  );

  return <ApodContext.Provider value={value}>{children}</ApodContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApod(): ApodContextValue {
  const context = useContext(ApodContext);
  if (!context) {
    throw new Error('useApod must be used within an ApodProvider');
  }
  return context;
}
