# Dungeonsmith

[![Deploy frontend to GitHub Pages](https://github.com/kcode-15/Dungeonsmith/actions/workflows/pages.yml/badge.svg)](https://github.com/kcode-15/Dungeonsmith/actions/workflows/pages.yml)

Dungeonsmith is an online tabletop for Dungeons & Dragons campaigns. Dungeon Masters can create rooms and build shared maps, while players join with a room code and character name—no player account required.

Live site: [kcode-15.github.io/Dungeonsmith](https://kcode-15.github.io/Dungeonsmith/)

## Features

- **DM accounts with Clerk** — Sign in to create and manage campaign rooms.
- **Accountless player joins** — Enter a short room code and character name to sit at the table.
- **Shared terrain maps** — Paint a grid with terrain types and keep the map in sync for everyone in the room.
- **Table chat** — Keep in-character discussion and out-of-character planning beside the map.
- **Combat tracking** — Start encounters, manage player and enemy combatants, set initiative, advance turns, and roll attacks.
- **Room voice** — Join WebRTC voice chat for peer-to-peer table talk.
- **Responsive React interface** — Uses reusable UI components and a campaign-book-inspired visual style.

## How it works

```text
React / Vite frontend
        |
        | HTTP, CORS, and HttpOnly player-session cookies
        v
Express API
        |
        +--> PostgreSQL + Drizzle ORM
        |
        +--> Clerk authentication for Dungeon Masters
```

- DMs authenticate with Clerk.
- Players receive room-scoped, HttpOnly session cookies.
- Only session-token hashes are stored in PostgreSQL.
- Room maps, combat state, and messages are persisted in the database.
- The frontend shares state through the generated API client and polling.
- Voice participants exchange WebRTC offers, answers, and ICE candidates through the API.
- Voice works without a paid TURN provider when players can connect directly; Cloudflare TURN relay is optional.

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React, Vite, TypeScript, Tailwind CSS, Radix UI, TanStack Query, Wouter |
| Authentication | Clerk |
| API | Express 5 |
| Database | PostgreSQL, Drizzle ORM |
| Validation | Zod and generated Zod schemas |
| API client | Orval-generated React hooks |
| Voice | WebRTC |
| Package management | pnpm workspaces |
| Deployments | GitHub Pages and Render |

## Repository layout

```text
artifacts/
  tabletop-rooms/       React frontend
  api-server/          Express API
lib/
  api-spec/            OpenAPI contract
  api-client-react/    Generated React API hooks
  api-zod/             Generated Zod validation schemas
  db/                  PostgreSQL schema and Drizzle configuration
docs/
  deployment.md        Production deployment guide
.github/workflows/
  pages.yml            GitHub Pages deployment workflow
render.yml             Render API service configuration
```

## Prerequisites

- Node.js 24 or newer
- pnpm 10
- PostgreSQL database
- A Clerk application

Enable Corepack if pnpm is not already available:

```bash
corepack enable
```

## Local development

Install the workspace dependencies:

```bash
pnpm install --frozen-lockfile
```

### 1. Configure PostgreSQL

Set a PostgreSQL connection string:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/dungeonsmith"
```

Create or update the development schema:

```bash
pnpm --filter @workspace/db run push
```

Production schema changes should be reviewed and applied deliberately rather than with the development push command.

### 2. Start the API

Set the API environment variables:

```bash
export PORT=3001
export NODE_ENV=development
export DATABASE_URL="postgresql://user:password@localhost:5432/dungeonsmith"
export CORS_ORIGINS="http://localhost:5173"
export CLERK_PUBLISHABLE_KEY="pk_test_your_key"
export CLERK_SECRET_KEY="sk_test_your_key"
```

Start the API:

```bash
pnpm --filter @workspace/api-server run dev
```

The health endpoint is available at `http://localhost:3001/api/healthz`.

### 3. Start the frontend

In a second terminal:

```bash
export PORT=5173
export VITE_API_BASE_URL="http://localhost:3001"
export VITE_CLERK_PUBLISHABLE_KEY="pk_test_your_key"

pnpm --filter @workspace/tabletop-rooms run dev
```

Open `http://localhost:5173`.

The frontend build requires `VITE_CLERK_PUBLISHABLE_KEY`, and the API build requires both Clerk keys through its runtime environment.

## Environment variables

### Frontend

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes for a separate API | Absolute API origin, for example `https://api.example.com` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Public Clerk publishable key |
| `BASE_PATH` | For hosted subpaths | Vite base path, for example `/Dungeonsmith/` |
| `PORT` | Local only | Vite development server port |

### API

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Server-side Clerk secret key |
| `CORS_ORIGINS` | Production | Comma-separated exact frontend origins |
| `PORT` | Yes | API listening port |
| `NODE_ENV` | Recommended | Set to `development` or `production` |
| `LOG_LEVEL` | Optional | Pino log level; defaults to `info` |

Never place `DATABASE_URL` or `CLERK_SECRET_KEY` in frontend code or `VITE_*` variables.

## Useful commands

```bash
# Full workspace typecheck
pnpm run typecheck

# Full workspace build
pnpm run build

# Run frontend only
pnpm --filter @workspace/tabletop-rooms run dev

# Build frontend only
pnpm --filter @workspace/tabletop-rooms run build

# Run API only
pnpm --filter @workspace/api-server run dev

# Build API only
pnpm --filter @workspace/api-server run build

# Regenerate API client hooks and Zod schemas
pnpm --filter @workspace/api-spec run codegen

# Push development database schema changes
pnpm --filter @workspace/db run push
```

After changing `lib/api-spec/openapi.yaml`, regenerate the API client and Zod schemas before updating route or frontend code.

## API

The API is mounted under `/api` and includes health, room, combat, and voice routes.

```text
GET  /api/healthz

Room, player, map, and chat routes
Combat routes
Voice signaling routes
```

The frontend API origin is absolute in production and uses credentials for API requests so player-session cookies can be maintained.

## Deployment

The repository supports:

- **GitHub Pages** for the static React frontend
- **Render** for the Express API
- **PostgreSQL** for room, player, map, combat, and message data

See [Deployment](docs/deployment.md) for:

- Render service configuration
- GitHub Actions variables
- Clerk origin and redirect settings
- CORS and cross-origin cookie considerations
- Production database guidance

## Security notes

- Player sessions are room-scoped HttpOnly cookies.
- Session cookies are secure and use `SameSite=None` in production.
- The API stores only hashes of player session tokens.
- Cross-origin deployments must configure exact CORS origins and credentialed browser requests.
- Use separate custom domains or test third-party cookie behavior when the frontend and API are on different registrable domains.

## Contributing

1. Create a feature branch.
2. Run `pnpm run typecheck`.
3. Build the affected package or run `pnpm run build`.
4. Open a pull request with the affected frontend, API, schema, or documentation noted.
