# Blog Platform

A full-stack blogging platform built with Next.js, Prisma and PostgreSQL.

Work in progress: the project setup, database and API foundation are in place. Auth and posts are next.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- PostgreSQL with Prisma ORM
- Zod for request validation
- Tailwind CSS
- Vitest, ESLint, Prettier, GitHub Actions

## Getting started

You need Node.js 24 (see `.nvmrc`) and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run dev
```

The app runs at http://localhost:3000. `GET /api/health` returns `{ "status": "ok" }` once the app can reach the database.

## Scripts

| Script                            | Description                                                       |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                     | Start the dev server                                              |
| `npm run build` / `npm start`     | Production build / serve it                                       |
| `npm run lint`                    | ESLint                                                            |
| `npm run format` / `format:check` | Prettier                                                          |
| `npm run typecheck`               | Generate route types and run `tsc`                                |
| `npm test`                        | Unit tests (`test:watch` and `test:coverage` are also available)  |
| `npm run db:migrate`              | Apply migrations, or create a new one after changing the schema   |
| `npm run db:generate`             | Regenerate the Prisma client (also runs automatically on install) |
| `npm run db:studio`               | Browse and edit the database in Prisma Studio                     |

## Project structure

```
prisma/           schema and migrations
src/app/          pages and API route handlers
src/server/       server-only code: database client, API error handling and validation
src/generated/    Prisma client, generated on install and not committed
```
