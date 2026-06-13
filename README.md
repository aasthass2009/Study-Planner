# Study Planner

A full-stack study planning app: track subjects, tasks, weekly study schedules, and progress.

**Stack:** React + TypeScript + Tailwind (Vite) · Node + Express · PostgreSQL + Prisma · JWT auth · Recharts · Radix UI · Lucide icons.

```
.
├── client/          # React app (Vite)
└── server/          # Express API
    └── prisma/      # Schema, migrations, seed
```

## Prerequisites

- Node 18+
- A running PostgreSQL instance

## 1. Database + Server

No Postgres handy? Spin one up with Docker (matches the default `DATABASE_URL`):

```bash
docker compose up -d        # postgres on localhost:5433
```

```bash
cd server
cp .env.example .env          # then edit DATABASE_URL and JWT_SECRET
npm install
npm run db:push               # create tables from the Prisma schema
npm run db:seed               # load demo subjects, tasks, schedule
npm run dev                   # API on http://localhost:4000
```

The schema lives at `server/prisma/schema.prisma` (configured via `prisma.schema` in `server/package.json`).

### Demo login

```
email:    demo@studyplanner.app
password: password123
```

## 2. Client

```bash
cd client
cp .env.example .env          # VITE_API_URL defaults to http://localhost:4000/api
npm install
npm run dev                   # app on http://localhost:5173
```

## Scripts

| Location | Command          | Purpose                          |
|----------|------------------|----------------------------------|
| server   | `npm run dev`    | Start API with hot reload (tsx)  |
| server   | `npm run build`  | Compile TypeScript               |
| server   | `npm run db:push`| Push schema to the database      |
| server   | `npm run db:seed`| Seed demo data                   |
| server   | `npm run db:studio`| Open Prisma Studio             |
| client   | `npm run dev`    | Start Vite dev server            |
| client   | `npm run build`  | Production build                 |

## API

| Method | Route                  | Description            |
|--------|------------------------|------------------------|
| POST   | `/api/auth/register`   | Create account         |
| POST   | `/api/auth/login`      | Log in, returns JWT    |
| GET    | `/api/auth/me`         | Current user           |
| GET/POST | `/api/subjects`      | List / create subject  |
| PUT/DELETE | `/api/subjects/:id`| Update / delete        |
| GET/POST | `/api/tasks`         | List (filter/sort) / create |
| PUT/DELETE | `/api/tasks/:id`   | Update / delete        |
| GET/POST | `/api/schedule`      | List / create block    |
| PUT/DELETE | `/api/schedule/:id`| Update / delete        |

All routes except `register`/`login` require `Authorization: Bearer <token>`.
