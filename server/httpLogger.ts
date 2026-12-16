import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import pino from "pino";
import { pinoHttp, type HttpLogger } from "pino-http";
import { logger } from "./logger.js";

interface SocketWithTls {
  encrypted?: boolean;
  remoteAddress?: string;
  remotePort?: number;
  localAddress?: string;
  localPort?: number;
}

function getPathname(url: string | undefined): string {
  if (!url) {
    return "/";
  }
  const queryIndex = url.indexOf("?");
  return queryIndex === -1 ? url : url.slice(0, queryIndex);
}

/**
 * HTTP request/response logging middleware backed by the SSOT Pino logger.
 * Correlates logs with X-Request-Id and captures networking metadata without sensitive headers.
 */
export const httpLogger: HttpLogger<IncomingMessage, ServerResponse> = pinoHttp({
  logger,
  genReqId(_req, res) {
    const requestId = res.getHeader("x-request-id");
    if (typeof requestId === "string" && requestId.length > 0) {
      return requestId;
    }
    return randomUUID();
  },
  autoLogging: {
    ignore(req) {
      return getPathname(req.url) === "/health";
    },
  },
  customLogLevel(_req, res, error) {
    if (error || res.statusCode >= 500) {
      return "error";
    }
    if (res.statusCode >= 400) {
      return "warn";
    }
    return "info";
  },
  customSuccessMessage(req, res, responseTime) {
    const method = req.method ?? "HTTP";
    const url = req.url ?? "/";
    // * checks if the req/res cycle completed end to end without interruptions
    if (!req.readableAborted && res.writableEnded) {
      return `${method} ${url} -> ${res.statusCode} (${responseTime}ms)`;
    }
    return `${method} ${url} aborted (${responseTime}ms)`;
  },
  customErrorMessage(req, res, error) {
    const method = req.method ?? "HTTP";
    const url = req.url ?? "/";
    return `${method} ${url} -> ${res.statusCode}: ${error.message}`;
  },
  serializers: {
    req(serializedReq: pino.SerializedRequest) {
      const rawReq = serializedReq.raw as IncomingMessage | undefined;
      const socket = rawReq?.socket as SocketWithTls | undefined;
      const headers = serializedReq.headers ?? {};

      return {
        id: serializedReq.id,
        method: serializedReq.method,
        url: serializedReq.url,
        httpVersion: rawReq?.httpVersion,
        remoteAddress: serializedReq.remoteAddress ?? socket?.remoteAddress,
        remotePort: serializedReq.remotePort ?? socket?.remotePort,
        localAddress: socket?.localAddress,
        localPort: socket?.localPort,
        encrypted: Boolean(socket?.encrypted),
        headers: {
          host: headers.host,
          origin: headers.origin,
          referer: headers.referer,
          "user-agent": headers["user-agent"],
          "x-forwarded-for": headers["x-forwarded-for"],
          "x-real-ip": headers["x-real-ip"],
          accept: headers.accept,
          "accept-encoding": headers["accept-encoding"],
        },
      };
    },
    res(serializedRes: pino.SerializedResponse) {
      const headers = serializedRes.headers ?? {};
      return {
        statusCode: serializedRes.statusCode,
        headers: {
          "content-type": headers["content-type"],
          "content-length": headers["content-length"],
          "x-request-id": headers["x-request-id"],
        },
      };
    },
    err: pino.stdSerializers.err,
  },
});

export default httpLogger;
