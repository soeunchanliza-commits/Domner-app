# CLAUDE.md

Project guide and conventions for **DOMNER (ដំណើរ)** — *"Your Journey, Your Cambodia."*

## Tech Stack
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Google Maps Platform (`@vis.gl/react-google-maps`)
- **Backend**: Node.js + Express (`server.ts`, run via `tsx`) + Firebase Admin token verification + Gemini travel assistant (`/api/assistant`)
- **Database**: Managed PostgreSQL (Cloud SQL for PostgreSQL) via Drizzle ORM (`drizzle-orm/node-postgres`, `drizzle-orm/pg-core`, `pg`)

## Active App vs. Reference Structure
- **Active runtime (runs on port `3000` from the repo root)**:
  - `server.ts` — Express API + Vite dev middleware (serves static `dist/` in production).
  - `src/` — React UI (`App.tsx`, `components/`, `data/`, `services/`, `utils/`, `types/`).
  - `src/db/schema.ts` — Drizzle PostgreSQL schema (`users`, `favorites`, `itinerary_stops`, `bookings`).
  - `src/db/drizzle.config.ts` — Drizzle Kit config (`out: ./db/migrations`, reads `SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`).
  - `src/db/index.ts` — Lazy `pg.Pool` singleton using discrete `SQL_*` environment variables.
  - `src/db/domner.ts` — Parameterized Drizzle query helpers with sanitized errors.
  - `src/lib/firebase.ts` & `src/lib/firebase-admin.ts` — Client and server Firebase Auth setup.
  - `src/middleware/auth.ts` — `requireAuth` Express middleware verifying `Authorization: Bearer <idToken>`.
- **Reference / standalone folders**:
  - `frontend/` — Separated React + Vite layout (`public/`, `src/assets/`, `components/`, `pages/`, `layouts/`, `services/`, `hooks/`, `App.jsx`, `main.jsx`, `package.json`).
  - `backend/` — Separated Node.js + Express layout (`src/config/`, `controllers/`, `routes/`, `services/`, `middleware/`, `models/`, `server.js`, `package.json`).
  - `db/` — Standalone SQL artifacts (`schema/`, `migrations/`, `seeds/`).
  - `.github/workflows/ci.yml` — CI workflow (type check, unit tests, build).
  - `docs/ARCHITECTURE.md` — Architecture and API overview.

## Commands
```bash
npm run dev      # Start Express + Vite dev server on http://localhost:3000
npm run lint     # Type-check with tsc --noEmit
npm run build    # Build production frontend bundle to dist/
npm start        # Run production server (tsx server.ts)
```

Unit tests (Node built-in test runner via `tsx`):
```bash
npx --yes tsx --test src/utils/planner.test.ts src/utils/payment.test.ts src/data/cambodiaProvinces.test.ts
```

## API Routes
| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| POST | `/api/assistant` | Public | Gemini travel suggestion curator |
| GET | `/api/me` | Bearer | Get/upsert signed-in traveler profile |
| GET / PUT | `/api/favorites` | Bearer | List or toggle saved items |
| GET / POST | `/api/itinerary` | Bearer | List or add itinerary stops |
| DELETE | `/api/itinerary/:stopId` | Bearer | Delete an itinerary stop |
| GET / POST | `/api/bookings` | Bearer | List or create confirmed bookings |
| PATCH | `/api/bookings/:reference/cancel` | Bearer | Cancel a booking |

## Conventions & Guardrails
- **ESM imports**: Use explicit file extensions (`.ts`/`.js`) on relative imports in server and `src/db/` files; never import bare directories.
- **Database**: Always use discrete `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME` variables (`pg.Pool` object config) with `ssl: false` for the local Auth Proxy socket. Never introduce `DATABASE_URL`, eager startup DB probes, or retry/reconnect loops.
- **Firebase config**: Always load `firebase-applet-config.json` via static JSON import—never `fs.readFileSync` or `require()`.
- **Auth & security**: Protect user-scoped API routes with `requireAuth`. Never commit secrets or hardcode API keys; keep placeholders in `.env.example`.
- **Google Maps**: Resolve Cambodia provinces, districts, communes, and villages dynamically via Google Places API (`region: "KH"`, `includedRegionCodes: ["kh"]`). Do not hardcode coordinates.
- **Styling**: Use Tailwind CSS (`src/index.css`) and keep DOMNER's forest-green (`#173D2D`) and warm ivory (`#F7F5F0` / `#FBF9F5`) palette with muted gold (`#C28E3A`) accents.
- **UI boundaries**: Do not expose database internals, connection status, or SQL logs in user-facing UI.
- **Verification**: After changes, run the unit tests, `npm run lint`, and `npm run build`.
