import axios from 'axios';
import type { ApodApiEnvelope, ApodItem } from '../types/apod.types';
import { sortApodsByDateDesc } from '../utils/apod.utils';

// const DEFAULT_SERVER_URL = 'http://localhost:3000';
const DEFAULT_SERVER_URL = '';

function getServerBaseUrl(): string {
  const raw = import.meta.env.VITE_SERVER_URL;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim().replace(/\/+$/, '');
  }
  return DEFAULT_SERVER_URL;
}

const apiClient = axios.create({
  baseURL: getServerBaseUrl(),
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidApodItem(item: unknown): item is ApodItem {
  if (!isRecord(item)) {
    return false;
  }

  return (
    typeof item.post_id === 'number' &&
    Number.isFinite(item.post_id) &&
    typeof item.title === 'string' &&
    typeof item.date === 'string' &&
    typeof item.media_type === 'string' &&
    typeof item.explanation === 'string' &&
    typeof item.url === 'string'
  );
}

function extractApodArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (isRecord(payload)) {
    const envelope = payload as Partial<ApodApiEnvelope>;
    if (envelope.ok === false) {
      throw new Error('The cosmos archive reported an unsuccessful response.');
    }
    if (Array.isArray(envelope.data)) {
      return envelope.data;
    }
  }

  throw new Error('Received an unexpected response format from the server.');
}

function normalizeApodItem(item: ApodItem): ApodItem {
  return {
    date: item.date.trim(),
    post_id: item.post_id,
    title: item.title.trim() || 'Untitled Cosmic Capture',
    media_type: item.media_type.trim() || 'image',
    explanation: item.explanation,
    credit: typeof item.credit === 'string' ? item.credit : '',
    copyright: typeof item.copyright === 'string' ? item.copyright : undefined,
    alt: typeof item.alt === 'string' && item.alt.trim() ? item.alt.trim() : item.title.trim(),
    url: item.url.trim(),
    hdurl: typeof item.hdurl === 'string' && item.hdurl.trim() ? item.hdurl.trim() : undefined,
  };
}

/**
 * Fetches the latest APOD entries from the Express backend and sorts them newest-first.
 */
export async function fetchApodItems(): Promise<ApodItem[]> {
  const response = await apiClient.get<unknown>('/apod');
  const rawList = extractApodArray(response.data);

  if (rawList.length === 0) {
    return [];
  }

  const validItems = rawList.filter(isValidApodItem).map(normalizeApodItem);

  if (validItems.length === 0) {
    throw new Error('The server returned APOD entries in an invalid format.');
  }

  return sortApodsByDateDesc(validItems);
}

/**
 * Formats an Axios or runtime error into a clear, user-facing message.
 */
export function getApodErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'The request to the Holy Cosmos server timed out. Please try again.';
    }
    if (!error.response) {
      return 'Unable to reach the Holy Cosmos server. Please verify the backend is running and try again.';
    }
    const status = error.response.status;
    if (status >= 500) {
      return `The Holy Cosmos server encountered an error (${status}). Please try again shortly.`;
    }
    return `Request failed with status ${status}. Please try again.`;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return 'An unexpected error occurred while loading cosmic imagery.';
}
