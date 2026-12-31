# DOMNER (ដំណើរ) — Your Journey, Your Cambodia

Full-stack Cambodia travel discovery, interactive mapping, itinerary planning, and booking web application.

## Tech Stack
- **Frontend**: React.js (Vite) + Tailwind CSS + Google Maps Platform
- **Backend**: Node.js + Express.js + Firebase Auth token verification
- **Database**: PostgreSQL (managed Cloud SQL for PostgreSQL via Drizzle ORM; compatible SQL schema & seeds provided in `db/`)

## Folder Structure
```text
.
├── src/                  # Active AI Studio full-stack frontend & Drizzle DB layer
│   ├── db/               # Drizzle schema, config, lazy pg.Pool, and queries
│   ├── lib/              # Firebase client & Admin SDK helpers
│   ├── middleware/       # Express auth middleware
│   └── ...               # React views, components, maps, payment, planner
├── server.ts             # Active Express server + Vite middleware (port 3000)
├── frontend/             # Separated React.js + Vite structure
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── backend/              # Separated Node.js + Express structure
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── server.js
│   └── package.json
├── db/                   # PostgreSQL SQL artifacts
│   ├── migrations/
│   ├── seeds/
│   └── schema/
├── .github/workflows/    # CI build, lint, and unit test workflow
├── docs/                 # Architecture documentation
├── .env.example
├── .gitignore
└── README.md
```

## Quick Start (Active App)
```bash
npm install
npm run dev      # Starts Express + Vite on http://localhost:3000
npm run lint     # Type-checks with TypeScript
npm run build    # Builds the production Vite bundle
```

Run unit tests:
```bash
npx --yes tsx --test src/utils/planner.test.ts src/utils/payment.test.ts src/data/cambodiaProvinces.test.ts
```

> **Database Note**: This environment provisions managed PostgreSQL via Cloud SQL using discrete `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME` parameters (plus `SQL_ADMIN_USER`/`SQL_ADMIN_PASSWORD` for Drizzle schema pushes) rather than Neon PostgreSQL. SQL files in `db/` mirror the exact schema.
