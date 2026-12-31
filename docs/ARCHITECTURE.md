# DOMNER Architecture Overview

## Stack
- **Frontend**: React 19 + Vite + Tailwind CSS + Google Maps Platform (`@vis.gl/react-google-maps`)
- **Backend**: Node.js + Express + Firebase Admin ID-token verification + Gemini travel assistant
- **Database**: Managed PostgreSQL (Cloud SQL for PostgreSQL) accessed with Drizzle ORM and `pg.Pool`

## Active Runtime vs. Reference Monorepo Structure
The AI Studio live preview runs directly from the workspace root:
- `server.ts` serves both `/api/*` endpoints and the Vite SPA on port `3000`.
- `src/` holds the active React frontend (`App.tsx`, `components/`, `data/`, `services/`, `utils/`).
- `src/db/` holds the active Drizzle PostgreSQL schema (`schema.ts`), config (`drizzle.config.ts`), pool (`index.ts`), and query helpers (`domner.ts`).
- `db/` holds standalone SQL reference schema, migrations, and seed scripts.
- `frontend/` and `backend/` provide the clean separated React + Express starter structure matching the requested monorepo layout.

## API Routes
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check |
| POST | `/api/assistant` | Public | Gemini travel suggestion curator |
| GET | `/api/me` | Bearer | Get/upsert authenticated traveler profile |
| GET / PUT | `/api/favorites` | Bearer | List or toggle saved destinations |
| GET / POST | `/api/itinerary` | Bearer | List or create itinerary stops |
| DELETE | `/api/itinerary/:stopId` | Bearer | Remove an itinerary stop |
| GET / POST | `/api/bookings` | Bearer | List or record confirmed bookings |
| PATCH | `/api/bookings/:reference/cancel` | Bearer | Mark a booking as cancelled |

## Environment Variables
See `.env.example` for the full list of required keys (`GEMINI_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY`, `APP_URL`, and `SQL_*` database parameters). Never commit real secret values.
