import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import helmet from "helmet";
import { getAPOD } from "./main.js";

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
app.use(express.json({ limit: "1mb" }));
app.use(
  express.urlencoded({
    extended: false,
    limit: "10kb",
    parameterLimit: 100,
  }),
);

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
 */
app.get("/apod", async (_req, res) => {
  const data = await getAPOD()

  res.status(200).json({
    ok: true,
    statusCode: 200,
    data
  })
})

const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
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

  if (statusCode >= 500) {
    console.error("Unhandled request error", {
      requestId,
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });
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