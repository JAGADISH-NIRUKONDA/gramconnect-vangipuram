# GramConnect — Vangipuram Panchayat Management System

An independent community-support platform for **Vangipuram, Andhra Pradesh**, designed to help residents, field staff, and local administrators organize day-to-day Gram Panchayat workflows, service requests, and public information.

> **Disclaimer:** GramConnect is an independent community-support platform and is **not** an official government portal.

## Purpose & Planned Features

As outlined in [docs/architecture.md](docs/architecture.md), GramConnect is planned around a modular monolith architecture covering:

- **Identity & Access (`auth`)**: Role-based access for residents, field staff, and administrators.
- **Citizen & Household Registry (`citizens`)**: Resident profiles, household records, and ward mapping.
- **Grievances & Service Requests (`grievances`)**: Reporting, assignment, and status tracking for local issues (water, sanitation, streetlights, roads).
- **Certificates & Approvals (`certificates`)**: Intake, verification, and issuance workflows for local certificates and NOCs.
- **Welfare & Schemes (`schemes`)**: Scheme eligibility information and application/beneficiary tracking.
- **Announcements & Notices (`notices`)**: Gram Sabha schedules, public notices, and ward-level updates.

## Technology Stack

- Backend uses Node.js, TypeScript and Express in a modular monolith.
- Prisma manages SQLite and database migrations.
- The web client uses React, TypeScript, React Router and Vite.
- The planned mobile client uses Expo / React Native with TypeScript.

## Web setup

Use Node.js 22.17+ and npm. From the repository root run

```sh
cd apps/web
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env` for the copy step.
Open the URL Vite prints (usually [localhost:5173](http://localhost:5173)).
The placeholder routes are Public Visitor (`/`), Citizen (`/citizen`) and
Ward Member (`/ward-member`). They work without the API and load no personal data.

The client in `src/lib/api.ts` uses `VITE_API_BASE_URL`, defaulting to `/api`.
Vite forwards development requests under `/api` to `http://localhost:3000`.
To use another server, set the full API base URL including `/api` before
starting Vite or building. Keep secrets out of browser environment variables.

From `apps/web`, run `npm run typecheck` for TypeScript checks, `npm run build`
to check types and produce `dist/`, and `npm run preview` to serve the build.
For production, route browser navigation to `index.html` and forward `/api`
to the backend if using the default API base.

## API setup

Use Node.js 22.17+ and npm. From the repository root run

```sh
cd apps/api
npm ci
cp .env.example .env
npm run build
npm run db:init
npm run db:deploy
npm start
```

On Windows PowerShell, use `Copy-Item .env.example .env` for the copy step.
The default `PORT` is 3000. Prisma resolves `DATABASE_URL=file:./dev.db`
relative to `prisma/schema.prisma`, creating `apps/api/prisma/dev.db`.

Use `npm run dev` for development with automatic restarts.
[GET /health](http://localhost:3000/health) returns HTTP 200 with
`{"status":"ok"}` when the database responds and HTTP 503 if the query fails.

## Project structure

- `apps/web/src/` contains shared components, global styles and feature routes.
- `apps/api/src/index.ts` starts the server and registers the health check.
- `apps/api/src/modules/` includes empty wards, households and residents directories.
- `apps/api/prisma/` contains the schema and migration history.

There are no business tables yet. After editing the schema, run
`npm run db:migrate -- --name change_name` from `apps/api` and commit the
generated migration. Use `npm run db:deploy` to apply committed migrations.
