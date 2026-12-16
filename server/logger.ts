import pino, { type Logger, type LoggerOptions } from "pino";
import { env } from "./env.config.js";

const isDevelopment = env.nodeEnv === "development";

// * SSOT logger config
const loggerOptions: LoggerOptions = {
  level: env.logLevel,
  base: {
    service: "holycosmos-server",
    env: env.nodeEnv,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['x-api-key']",
      "res.headers['set-cookie']",
    ],
    censor: "[REDACTED]",
  },
  serializers: {
    err: pino.stdSerializers.err,
  },
  ...(isDevelopment
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
};

/**
 * Single source of truth (SSOT) Pino logger instance for the server.
 * Emits pretty logs only in development and structured JSON in all other environments.
 */
export const logger: Logger = pino(loggerOptions);

export default logger;
