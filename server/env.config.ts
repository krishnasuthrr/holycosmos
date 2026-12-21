import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot =
  basename(dirname(moduleDirectory)) === "dist"
    ? resolve(moduleDirectory, "../..")
    : resolve(moduleDirectory, "..");

// * Server finds the root .env
dotenv.config({ path: resolve(projectRoot, ".env") });

const DEFAULT_CORS_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

function parsePort(value: string | undefined): number {
  if (!value?.trim()) {
    return 3000;
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
}

function parseCorsOrigins(value: string | undefined): string[] {
  if (!value) {
    return DEFAULT_CORS_ORIGINS;
  }

  const origins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
}

const VALID_LOG_LEVELS = new Set([
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
]);

function parseLogLevel(value: string | undefined, nodeEnv: string): string {
  const normalized = value?.trim().toLowerCase();
  if (normalized && VALID_LOG_LEVELS.has(normalized)) {
    return normalized;
  }

  return nodeEnv === "development" ? "debug" : "info";
}

const nodeEnv = process.env.NODE_ENV ?? "development";

// * Creates an immutable, unalterable object 
export const env = Object.freeze({
  nodeEnv,
  port: parsePort(process.env.PORT),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  logLevel: parseLogLevel(process.env.LOG_LEVEL, nodeEnv),
});