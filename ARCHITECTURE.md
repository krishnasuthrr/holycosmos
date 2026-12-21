# Holy Cosmos! — System Architecture

Holy Cosmos! is a TypeScript monorepo built with npm Workspaces (`client` and `server`) that surfaces the 10 most recent entries from NASA's Astronomy Picture of the Day (APOD) archive.

## 1. Repository & Workspace Structure

```text
holycosmos/
├── package.json              # Root npm workspace scripts (dev, build, typecheck, start)
├── tsconfig.base.json        # Shared strict TypeScript compiler options
├── AGENTS.md                 # Agent instructions referencing this document
├── ARCHITECTURE.md           # End-to-end architecture, data models, and data flow
├── server/                   # @holycosmos/server (Node.js + Express 5 + TypeScript)
│   ├── index.ts              # HTTP server entrypoint (binds env.port, logs startup via Pino)
│   ├── env.config.ts         # Frozen environment config (NODE_ENV, PORT, CORS_ORIGIN, LOG_LEVEL)
│   ├── logger.ts             # SSOT Pino logger config (pretty in dev only, JSON in prod, redaction)
│   ├── httpLogger.ts         # pino-http middleware (request ID correlation & networking metadata)
│   ├── app.ts                # Express app, Helmet, Request-ID, HTTP logger, CORS, routes, error handler
│   ├── main.ts               # NASA APOD upstream client, ApodUpstreamError & ApodItem data model
│   └── tsconfig.json
└── client/                   # @holycosmos/client (React 19 + Vite 8 + Tailwind CSS v4)
    ├── .env                  # VITE_SERVER_URL configuration
    ├── index.html            # Root HTML + Google Fonts (Bitcount Grid Double, Space Grotesk, Manrope)
    ├── vite.config.ts        # Vite + React + @tailwindcss/vite configuration
    └── src/
        ├── main.tsx          # React root mount
        ├── index.css         # Tailwind v4 theme tokens, starfield layers, shimmer & prose styles
        ├── App.tsx           # BrowserRouter, ApodProvider, layout shell, and route table
        ├── types/
        │   └── apod.types.ts # Frontend ApodItem, ApodApiEnvelope, ApodContextValue types
        ├── services/
        │   └── apod.service.ts # Axios client, payload validation, error normalization
        ├── context/
        │   └── ApodContext.tsx # Shared single-fetch state provider & retry/lookup helpers
        ├── utils/
        │   ├── apod.utils.ts # UTC date parsing/sorting/formatting & URL/media checks
        │   └── sanitize.ts   # DOMPurify HTML sanitization & metadata refinement
        ├── components/
        │   ├── StarfieldBackground.tsx
        │   ├── Navbar.tsx
        │   ├── ImageLoader.tsx
        │   ├── ImageLightbox.tsx
        │   ├── FeaturedApod.tsx
        │   ├── ApodCard.tsx
        │   └── StatusState.tsx
        └── pages/
            ├── Home.tsx
            ├── Gallery.tsx
            ├── ApodDetails.tsx
            └── NotFound.tsx
```

## 2. Backend Architecture (`@holycosmos/server`)

### Entry & Middleware Stack (`server/index.ts`, `server/app.ts`)

`server/index.ts` imports the configured Express application from `server/app.ts`, binds `env.port` (from `server/env.config.ts`), and logs startup through the SSOT `logger`.

Requests pass through the following middleware pipeline in `server/app.ts`:

1. **App Hardening:** Disables `x-powered-by`, disables `trust proxy`, and sets `query parser` to `"simple"`.
2. **Security Headers (`helmet`):** Sets `Content-Security-Policy` (`frame-ancestors 'none'`) and `X-Frame-Options: DENY` to prevent clickjacking.
3. **Request Correlation (`requestIdMiddleware`):** Assigns a UUID (`crypto.randomUUID()`) to `res.locals.requestId` and echoes it in the `X-Request-Id` response header.
4. **Structured HTTP Logging (`httpLogger` in `server/httpLogger.ts`):** Uses `pino-http` backed by the SSOT logger in `server/logger.ts`:
   - Reuses `X-Request-Id` as `req.id` and attaches `req.log` to incoming requests.
   - Logs request/response metadata including method, URL, HTTP version, socket networking details (`remoteAddress`, `remotePort`, `localAddress`, `localPort`, `encrypted`), curated safe headers (`host`, `origin`, `referer`, `user-agent`, `x-forwarded-for`, `x-real-ip`, `accept`, `accept-encoding`), response status/headers, and `responseTime`.
   - Ignores `/health` probes during automatic request logging, sets level by status (`info` for 2xx/3xx, `warn` for 4xx, `error` for 5xx), and relies on `logger.ts` for header redaction and environment formatting (`pino-pretty` only when `NODE_ENV=development`; raw NDJSON otherwise).
5. **CORS (`cors`):** Configured via `corsOptions`:
   - Reads allowed origins from comma-separated `process.env.CORS_ORIGIN`, defaulting to local Vite dev/preview origins (`http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`).
   - Allows requests without an `Origin` header (e.g., server-to-server, curl, health checks) and origins in the allowlist.
   - Rejects disallowed origins with a `403` error forwarded to the centralized error handler.
   - Restricts methods to `GET`, `HEAD`, `OPTIONS`, permits `Content-Type` and `X-Request-Id` headers, exposes `X-Request-Id`, sets `optionsSuccessStatus: 204`, and caches preflight responses for 24 hours (`maxAge: 86400`).
6. **Body Parsers:** `express.json({ limit: "1mb" })` and `express.urlencoded({ extended: false, limit: "10kb", parameterLimit: 100 })`.
7. **Routes:**
   - `GET /health`: Returns `200` with `{ "status": "ok" }`.
   - `GET /apod`: Calls `getAPOD()` inside `try/catch`, logs fetched entry count at `debug`, forwards errors via `next(error)`, and responds `200` with `{ "ok": true, "statusCode": 200, "data": ApodItem[] }`.
8. **Centralized Error Handler (`errorHandler`):** Attaches `res.err` for `pino-http` error logging, inspects `error.status` / `error.statusCode`, logs any 5xx failure on `/health` explicitly, and returns `{ error, requestId }`.

### Upstream NASA Client (`server/main.ts`)

`getAPOD()` fetches page `1` with `per_page=10` and a `10s` `AbortSignal.timeout` from:

```text
https://science.nasa.gov/wp-json/wp/v2/apod-basic?page=1&per_page=10
```

Upstream timeouts throw `ApodUpstreamError` (`504`), while non-OK responses, network failures, invalid JSON, or non-array payloads throw `ApodUpstreamError` (`502`). `cleanApodResponse()` strips WordPress-specific fields (`permalink`, `basic_html`, `basic_html_url`) from `RawApodItem[]` and returns a clean `ApodItem[]` array.

## 3. Data Models

### `ApodItem` (`server/main.ts` & `client/src/types/apod.types.ts`)

The backend defines `ApodItem`, and the frontend mirrors the exact contract without importing backend runtime code:

| Field | Type | Description |
|---|---|---|
| `date` | `string` | Publication date (`YYYY-MM-DD`) |
| `post_id` | `number` | Unique NASA WordPress post ID used for routing (`/gallery/:postId`) |
| `title` | `string` | Observation title |
| `media_type` | `'image' \| 'video' \| (string & {})` | Media classification returned by NASA |
| `explanation` | `string` | Astronomy explanation containing HTML (`<strong>`, `<a>`, `<br>`, etc.) |
| `credit` | `string` | Attribution string (may contain HTML `<a>` links or `<br>` tags) |
| `copyright` | `string \| undefined` | Optional copyright notice (may contain HTML links or match `credit`) |
| `alt` | `string` | Accessibility text describing the visual |
| `url` | `string` | Canonical NASA web page URL |
| `hdurl` | `string \| undefined` | High-resolution image URL (or still-frame preview URL on some `video` entries) |

### API Response Envelope (`ApodApiEnvelope`)

```ts
export interface ApodApiEnvelope {
  ok: boolean;
  statusCode: number;
  data: ApodItem[];
}
```

## 4. Frontend Architecture (`@holycosmos/client`)

### Routing (`client/src/App.tsx`)

| Route | Component | Responsibility |
|---|---|---|
| `/` | `Home` | Minimalist space-themed hero with brand identity and CTA to `/gallery` |
| `/gallery` | `Gallery` | Prominent `FeaturedApod` (newest by `date`) + responsive CSS-columns masonry grid of `ApodCard` items |
| `/gallery/:postId` | `ApodDetails` | Full-resolution visual stage with interactive lightbox preview (zoom, pan, download), title, UTC-formatted date, sanitized explanation, credit/copyright metadata, NASA link, and invalid-ID fallback |
| `*` | `NotFound` | Space-themed 404 fallback |

### State Management & Single-Fetch Lifecycle

- `client/src/services/apod.service.ts` configures an Axios instance with `baseURL` from `import.meta.env.VITE_SERVER_URL` (falling back to `http://localhost:3000`).
- `fetchApodItems()` requests `GET /apod`, validates the response (`ApodApiEnvelope` or raw array fallback), filters/normalizes valid `ApodItem` entries, and sorts them newest-first using UTC date parsing (`sortApodsByDateDesc` in `client/src/utils/apod.utils.ts`).
- `ApodProvider` (`client/src/context/ApodContext.tsx`) wraps the application at the router level and initiates `loadApodOnce()` once on mount. A module-scoped in-flight promise (`sharedFetchPromise`) prevents duplicate requests during React StrictMode double-mounts or route transitions, while `retry()` forces a fresh fetch when recovering from errors.
- `featuredItem` is derived from `items[0]` (the newest entry by actual `date`), and `galleryItems` contains `items.slice(1)`.

### HTML Sanitization & Media Rendering

- **Sanitization (`client/src/utils/sanitize.ts`):**
  - `sanitizeExplanationHtml()` removes redundant leading `"Explanation:"` prefixes, normalizes paragraph spacing, and runs `DOMPurify.sanitize` with an explicit tag/attribute allowlist (`strong`, `b`, `em`, `i`, `a`, `br`, `p`, `span`, `sub`, `sup`).
  - `sanitizeMetadataHtml()` cleans `credit` and `copyright` strings that arrive as plain text or HTML with embedded links and line breaks.
  - A DOMPurify `afterSanitizeAttributes` hook resolves relative NASA paths against `https://science.nasa.gov`, strips non-`http:`/`https:` `href` values (such as obfuscated `mailto:` links), and enforces `target="_blank" rel="noopener noreferrer"` on external anchors.
  - `extractPlainText()` compares normalized `credit` and `copyright` text in `ApodDetails` to display a single combined `"Credit & Copyright"` block when identical, or separate blocks when distinct.
- **Aspect-Ratio-Preserving Gallery & Media Fallbacks (`ImageLoader.tsx`, `Gallery.tsx`):**
  - The gallery uses responsive CSS columns (`columns-1 sm:columns-2 lg:columns-3`) with `break-inside-avoid` cards and `h-auto w-full` images so each NASA photograph keeps its natural proportions without forced cropping.
  - `ImageLoader` displays an animated dark-navy shimmer while loading, fades images in on load (notifying an optional `onLoadSuccess` callback), and falls back gracefully on network failures, missing `hdurl` values, or non-image media (rendering `.jpg` still-frame previews with a `"Video"` badge when NASA provides a preview image in `hdurl`, or an informative fallback linking to NASA when no raster image is available).
  - `ImageLightbox` renders a portal-based fullscreen preview on `ApodDetails` with scroll-wheel, button, double-click, and keyboard zoom (`1x`–`5x`), drag-to-pan inspection, Escape/backdrop dismissal, and a bottom download button (fetching as a Blob for direct browser download with a new-tab fallback if cross-origin headers block `fetch`).

## 5. End-to-End Data Flow

```mermaid
sequenceDiagram
    participant Browser as Client (React + Axios)
    participant Context as ApodProvider
    participant Server as Express API (/apod)
    participant NASA as NASA WP APOD API

    Browser->>Context: Mount App (/, /gallery, or /gallery/:postId)
    Context->>Server: GET ${VITE_SERVER_URL}/apod (Origin: http://localhost:5173)
    Server->>Server: Validate CORS & attach X-Request-Id
    Server->>NASA: GET /wp-json/wp/v2/apod-basic?page=1&per_page=10
    NASA-->>Server: RawApodItem[10]
    Server-->>Context: 200 OK { ok: true, statusCode: 200, data: ApodItem[10] }
    Context->>Context: Validate, normalize & sort newest-first by UTC date
    Context-->>Browser: Provide featuredItem, galleryItems & getItemByPostId
    Browser->>Browser: Sanitize explanation/credit/copyright via DOMPurify
    Browser->>NASA: Load high-res images directly via hdurl
```

## 6. Environment Variables & Commands

- **Shared root `.env`:** Copy `.env.example` to `.env`. The server loads it with dotenv; Vite reads the same root file and exposes only `VITE_`-prefixed values to the client.
- **Environment values:** `NODE_ENV` (defaults to `development`), `PORT` (defaults to `3000`), `CORS_ORIGIN` (comma-separated origin allowlist; defaults to local Vite ports `5173` and `4173`), `LOG_LEVEL` (optional Pino level; defaults to `debug` in development and `info` otherwise), and `VITE_SERVER_URL` (defaults in the client to `http://localhost:3000`).
- **Workspace scripts:**
  - `npm run dev` — Runs client (`vite`) and server (`tsx watch index.ts`) concurrently.
  - `npm run build` — Runs `tsc -b && vite build` in `client` and `tsc -p tsconfig.json` in `server`.
  - `npm run typecheck` — Runs the client and server typechecks.
  - `npm run prod` — Builds both workspaces, sets `NODE_ENV=production`, and concurrently starts the compiled API and Vite's preview server for the built client on `127.0.0.1:4173`. This is a local production-mode smoke-test runner, not production-grade hosting; Vite explicitly intends `preview` for validating builds.

### Production Deployment Notes

- Set `VITE_SERVER_URL` to the publicly reachable API base URL **before building**; Vite embeds `VITE_` values into browser assets, so they are public and must never contain secrets.
- Set `CORS_ORIGIN` at server runtime to the exact deployed client origin(s). The local-origin defaults are not suitable for a public deployment.
- For production hosting, deploy `client/dist` to a static host/CDN and deploy the compiled Node server as its own service. Run `npm run build` during the build/release stage, then start the server with `npm run start --workspace=@holycosmos/server`.
- Running both processes through `concurrently` is useful for local end-to-end testing, but is generally not the production deployment model: `vite preview` is not a production web server, and a single process supervisor is less resilient than independently managed services. Use a platform process manager/container orchestrator for the API and a static hosting/CDN service for the client.
