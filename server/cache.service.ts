import type { ApodItem } from "./main.js";

export interface CacheJson {
    data: ApodItem[];
    lastUpdated: string;
    latestApod: string | undefined
}