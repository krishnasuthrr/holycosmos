import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";
import cors, { type CorsOptions } from "cors";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import helmet from "helmet";
import { env } from "./env.config.js";
import { httpLogger } from "./httpLogger.js";
import { logger } from "./logger.js";
import { getAPOD, type ApodItem } from "./main.js";
import fs from 'node:fs/promises';
import { isCacheJson, isToday } from "./index.js";


const allowedOrigins = env.corsOrigins;

const corsOptions: CorsOptions = {
  origin(requestOrigin, callback) {
    if (
      !requestOrigin ||
      allowedOrigins.includes("*") ||
      allowedOrigins.includes(requestOrigin)
    ) {
      callback(null, true);
      return;
    }

    const error = Object.assign(new Error("Origin not allowed by CORS"), {
      status: 403,
    });
    callback(error);
  },
  methods: ["GET", "HEAD", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-Request-Id"],
  exposedHeaders: ["X-Request-Id"],
  optionsSuccessStatus: 204,
  maxAge: 86400, // cache preflight requests for 24H
};

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", false);
app.set("query parser", "simple");

app.use(
  helmet({
    // block iframes, clickjacking
    contentSecurityPolicy: {
      directives: {
        frameAncestors: ["'none'"], // Blocks all framing in modern browsers
      },
    },
    // Sets X-Frame-Options: DENY for older browsers that don't support CSP
    xFrameOptions: { action: "deny" },
  })
);

const requestIdMiddleware: RequestHandler = (_req, res, next) => {
  const requestId = randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
};

app.use(requestIdMiddleware);
app.use(httpLogger);
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(
  express.urlencoded({
    extended: false,
    limit: "10kb",
    parameterLimit: 100,
  }),
);

// app.get("/", (req, res) => {
//   res.send("Ok")
// })

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// app.use((_req, res) => {
//   res.status(404).json({
//     error: "Not Found",
//     requestId: res.locals.requestId,
//   });
// });

/**
  how to safeguard this api?
  - headers can be spoofed
  - signatures can be exposed in DevTools, cURL
  - no payload is recieved from client
*/

// * in memory caching demo

app.get("/apod", async (req, res, next) => {
  const filePath = "./cache.apod.json";
  const rawData = await fs.readFile(filePath, 'utf-8');
  const jsonData = JSON.parse(rawData);

  if (isCacheJson(jsonData) && isToday(jsonData?.latestApod)) {
    return res.status(200).json({
      ok: true,
      statusCode: 200,
      data: jsonData.data
    })
  }

  return res.status(500).json({
    ok: false,
    statusCode: 500,
    message: "We fucked something up on our side"
  })
})

// app.get("/apod", async (req, res, next) => {
//   try {
//     const data = await getAPOD();
//     req.log.debug({ count: data.length }, "Fetched APOD entries from NASA");

//     res.status(200).json({
//       ok: true,
//       statusCode: 200,
//       data,
//     });
//   } catch (error) {
//     next(error);
//   }
// });

app.get("/test", (req, res) => {
  
})

const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  const normalizedError =
    error instanceof Error ? error : new Error("Unknown error");
  res.err = normalizedError;

  if (res.headersSent) {
    next(error);
    return;
  }

  const status = getErrorStatus(error);
  const statusCode =
    typeof status === "number" &&
    Number.isInteger(status) &&
    status >= 400 &&
    status <= 599
      ? status
      : 500;
  const requestIdHeader = res.getHeader("X-Request-Id");
  const requestId =
    typeof requestIdHeader === "string" ? requestIdHeader : undefined;

  const pathname = (req.url ?? "/").split("?")[0];
  if (statusCode >= 500 && pathname === "/health") {
    (req.log ?? logger).error(
      { err: normalizedError, requestId },
      "Unhandled health check error",
    );
  }

  res.status(statusCode).json({
    error: STATUS_CODES[statusCode] ?? "Internal Server Error",
    requestId,
  });
};

app.use(errorHandler);

function getErrorStatus(error: unknown): unknown {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  if ("status" in error && typeof error.status === "number") {
    return error.status;
  }

  return "statusCode" in error ? error.statusCode : undefined;
}

export { app };
export default app;