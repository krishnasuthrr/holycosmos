import app from "./app.js";
import type { CacheJson } from "./cache.service.js";
import { env } from "./env.config.js";
import { logger } from "./logger.js";
import { getAPOD, type ApodItem } from "./main.js";
import fs from 'node:fs/promises';

app.listen(env.port, () => {
  logger.info({ port: env.port, nodeEnv: env.nodeEnv }, "Server listening");
});

let apodData: ApodItem[];

async function initApod() {
  try {
    apodData = await getAPOD()
    logger.info({ service: "server" }, "Fetched APOD data from NASA on server start")
  } catch (error) {
    console.error(error)
    return
  }

  const filePath = "./cache.apod.json"

  const rawData = await fs.readFile(filePath, 'utf-8');

  const jsonData: CacheJson = JSON.parse(rawData);

  jsonData.data = apodData
  jsonData.lastUpdated = new Date().toISOString();
  jsonData.latestApod = apodData[0]?.date

  const updatedString = JSON.stringify(jsonData, null, 2);

  await fs.writeFile(filePath, updatedString, 'utf-8');

  logger.info({ service: "server" }, "APOD Data updated in .json file")
}

initApod()