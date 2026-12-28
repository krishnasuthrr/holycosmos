import app from "./app.js";
import type { CacheJson } from "./cache.service.js";
import { env } from "./env.config.js";
import { logger } from "./logger.js";
import { getAPOD, isApodItem, type ApodItem } from "./main.js";
import fs from 'node:fs/promises';

app.listen(env.port, () => {
  logger.info({ port: env.port, nodeEnv: env.nodeEnv }, "Server listening");
});

initApod()


let apodData: ApodItem[];

async function initApod() {

  const filePath = "./cache.apod.json"

  try {
    // * check whether the file exists
    await fs.access(filePath, fs.constants.F_OK);
  } catch (cause) {
    throw new Error(`Cache file not found at "${filePath}"`, { cause });
  }

  const rawData = await fs.readFile(filePath, 'utf-8');

  const jsonData: CacheJson = JSON.parse(rawData);

  // * check structure and validity of existing json
  if (isCacheJson(jsonData) && isToday(jsonData?.latestApod)) {
    logger.info({ service: "server", layer: "application" }, "Server startup: APOD json already valid")
    return
  }

  try {
    apodData = await getAPOD()
    logger.info({ service: "server", layer: "application" }, "Server startup: Fetched APOD data from NASA")
  } catch (error) {
    console.error(error)
    return
  }
  
  jsonData.data = apodData
  jsonData.lastUpdated = new Date().toISOString();
  jsonData.latestApod = apodData[0]?.date

  const updatedString = JSON.stringify(jsonData, null, 2);

  await fs.writeFile(filePath, updatedString, 'utf-8');

  logger.info({ service: "server", layer: "application" }, "APOD Data updated in .json file")
}

// * Helper Functions

export function isCacheJson(value: unknown): value is CacheJson {
  if (typeof value !== "object" || value === null) return false;

  const obj = value as Record<string, unknown>;

  return (
    Array.isArray(obj.data) && obj.data.every(isApodItem) &&
    typeof obj.lastUpdated === "string" &&
    typeof obj.latestApod === "string"
  );
}

export function isToday(date: string | undefined): boolean {
  const today = new Date().toISOString().split("T")[0];
  return date === today;
}