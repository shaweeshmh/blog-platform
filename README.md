# Blog Platform

A full-stack blogging platform built with Next.js, Prisma and PostgreSQL.

Live at **https://blog-platform-five-mocha.vercel.app**

If it doesn't load on mobile data, try Wi-Fi: some mobile networks block `*.vercel.app` addresses.

Accounts, posts (reading, writing, editing, deleting), likes and comments. Every change merged into `main` is tested and deployed automatically (see [Deployment](#deployment)).

How it's built and why: [System design](docs/system-design.md). The pipeline at work, from a failing check to the live site: [CI/CD in action](docs/ci-cd-demo.md).

## Beyond the brief

- **Responsive design:** every page is laid out for phones as well as desktops.
- **Dark mode:** the site follows the device's light or dark setting.
- **Serverless:** on Vercel, every API route runs as a serverless function (see [Deployment](#deployment)).
- **Comments and likes** on every post, with their counts and the reading time on the home page (see [Pages](#pages)).
- **Categories:** every post is filed under one category, and each category has its own page (see [Pages](#pages)).
- **Password strength:** sign-up rejects passwords that are easy to guess and shows a strength bar while you type (see [Security](docs/system-design.md#8-validation-errors-and-security)).
- **Docker:** one command runs the whole app, database included (see [Running with Docker](#running-with-docker)).

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- PostgreSQL with Prisma ORM
- Redux Toolkit for client state
- Zod for validation, shared by the forms and the API
- Tailwind CSS
- Vitest, React Testing Library, ESLint, Prettier, GitHub Actions

## Design patterns

- **Observer** (`src/server/posts/events.ts`): the posts service announces every change, such as a post edited or a comment added, and a listener clears the cached pages that change affects (`src/server/posts/cache.ts`). The service doesn't know about caching or Next.js, so it's tested on its own, and new reactions can subscribe without changing it.
- **Decorator** (`src/server/api`): `withErrorHandling` and `withAuth` wrap API route handlers. Handlers just throw errors and receive the signed-in user, while the decorators give every endpoint the same error responses and the same session check.
- **Singleton** (`src/server/db.ts`): one Prisma client per process, so reloads in development don't open a new pool of database connections each time.

The [system design](docs/system-design.md#6-design-patterns) explains each one, the problem it solves and the alternatives.

## Getting started

You need Node.js 24 (see `.nvmrc`) and Docker.

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run dev
```

After pulling a change that adds a migration, run `npm run db:migrate` again and restart `npm run dev`. The dev server keeps one database client for as long as it runs, so it only sees new tables after a restart.

The app runs at http://localhost:3000. `GET /api/health` returns `{ "status": "ok" }` once the app can reach the database.

`npm run build` also needs the database running, because the post lists and the newest posts' pages are prerendered at build time.

## Running with Docker

To run the whole app with only Docker installed, no Node.js:

```bash
docker compose --profile app up --build
```

Then open http://localhost:3000. Use `localhost` rather than your computer's network address: the session cookie is marked `Secure`, and browsers only accept that over HTTPS or on `localhost`. Set `APP_PORT` to use another port. `docker compose --profile app down` stops it; the data stays in a Docker volume.

This starts three containers: Postgres, a one-off job that applies the migrations, and the app itself, built from the `Dockerfile` as a standalone Next.js server that runs as a non-root user. The app gets its own database, `blog_app`, so it never mixes with the development data. Without `--profile app`, `docker compose up` still starts only the database, for development.

The image is built once and can then run against any database, so it doesn't bake the post lists into the home and category pages at build time like the Vercel build does: the lists are rendered on request, still from the cache (see `waitForRequestIfSelfHosted` in `src/server/posts/cache.ts`), and post pages are built on their first visit. That also means building the image doesn't need a database.

## Pages

| Path                 | Description                                                                     |
| -------------------- | ------------------------------------------------------------------------------- |
| `/`                  | Latest posts, 10 at a time, with "Load more" and each one's reading time        |
| `/categories/[slug]` | The latest posts in one category, paged the same way. Any other slug is a 404   |
| `/posts/[slug]`      | A single post, its likes and its comments. Its author also sees Edit and Delete |
| `/posts/new`         | Write a post. Signed-out visitors are sent to log in first                      |
| `/posts/[slug]/edit` | Edit a post. Anyone but its author gets the "not found" page                    |
| `/register`          | Create an account                                                               |
| `/login`             | Log in. `?next=/some/path` returns there afterwards                             |

Every post has one category, chosen in the editor from a fixed list: Tech, Food & Drink, Travel, Books and Life. It's shown on each card and above the post's title, and links to that category's page. A row of categories above the list switches between them.

Posts are plain text: a blank line starts a new paragraph. The editor checks the same rules as the API before sending, sends only the fields that changed when editing, and asks before the tab is closed with unsaved text. Deleting asks for confirmation first.

Hiding Edit and Delete from other users is only for the interface. The API checks the author on every change, so a request made outside the app gets a `404` too.

Signed-in users can like a post once and take the like back. The heart changes as soon as it's clicked, before the server answers, and changes back with a message if saving fails. Visitors who aren't signed in see the count and a link to log in. Each card on the home page shows its post's like count too, and how many comments it has.

Signed-in users can comment on a post, in plain text up to 2,000 characters. Comments are listed oldest first, 20 at a time, with Show more for the rest. A comment can be deleted by whoever wrote it and by the author of the post it's on.

### Caching

Post pages are cached and only rebuilt when a post changes. The post lists (the home page and each category's page) and the pages of the newest 10 posts are prerendered at build time. Any other post page is built on its first visit, with a skeleton shown meanwhile, and stored for everyone after it. When the API creates, edits or deletes a post, the posts service announces the change (`src/server/posts/events.ts`) and a listener clears the cached lists and that post's page (`src/server/posts/cache.ts`), so the next visitor sees the change. The category lists share one cache tag with the home page's, so a post moving to another category leaves both lists right. The service itself doesn't know about caching. Cached pages also refresh hourly, to catch changes made outside the app.

Likes are handled differently. The home page's like counts are part of its cached list, but a like refreshes that list in the background: the next visitor still gets the cached list while a new one is built, and the visitor after them sees the new count. A count that's a moment old is fine, unlike an edited title. Whether you liked a post depends on who's asking, so the post page loads that in the browser, along with the current count, and the cached page stays the same for everyone.

Comments are cached separately from the post, so a new comment doesn't clear the post itself. The first page of comments comes with the cached post page, so it's already in the HTML. Adding or deleting a comment announces the change the same way, and the listener clears that post's comments straight away, not in the background like likes: otherwise someone who reloads right after commenting could get the old list, without their comment. The comment counts on the home page are refreshed in the background, the same way as like counts, and once a post has been opened its card shows the count from the post page, including your own comments.

The browser keeps its own copies of pages it has visited or prefetched, and an API call can't clear them (only Server Actions can). Two things keep an author's own changes visible straight away:

- Redux holds the post lists for the whole visit (`src/features/posts/posts-slice.ts`). The posts are stored once and shared by the home page's list and each category's, and each list keeps its own pages. Creating, editing or deleting a post updates them directly, so the lists show the change even when the browser's copy of a page is a few minutes old. Pages loaded with "Load more" also survive going to a post and back.
- After saving, the editor calls `router.refresh()`, which fetches the post page again instead of showing the browser's copy.

Next also keeps recently visited pages mounted but hidden, so Back can restore them. The editor uses that to keep an unsaved draft, and clears itself once a post is saved, so writing another post starts with an empty form.

## API

All endpoints accept and return JSON. Errors use one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "fields": { "email": ["..."] }
  }
}
```

| Method | Path                      | Auth                   | Description                                                                                                                                |
| ------ | ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/auth/register`      | -                      | Create an account and sign in. `{ name, email, password }`                                                                                 |
| POST   | `/api/auth/login`         | -                      | Sign in. `{ email, password }`                                                                                                             |
| POST   | `/api/auth/logout`        | -                      | End the current session                                                                                                                    |
| GET    | `/api/auth/me`            | -                      | The signed-in user, or `{ "user": null }`                                                                                                  |
| GET    | `/api/posts`              | -                      | Newest posts first, with an excerpt, reading time, like count and comment count. `?limit=` (1-50, default 10), `?cursor=` and `?category=` |
| POST   | `/api/posts`              | Yes                    | Create a post. `{ title, content, category }`                                                                                              |
| GET    | `/api/posts/:id`          | -                      | One post with its full content                                                                                                             |
| PATCH  | `/api/posts/:id`          | Author                 | Edit a post. `{ title?, content?, category? }`                                                                                             |
| DELETE | `/api/posts/:id`          | Author                 | Delete a post                                                                                                                              |
| GET    | `/api/posts/:id/like`     | -                      | `{ count, liked }`. `liked` is `false` for visitors who aren't signed in                                                                   |
| PUT    | `/api/posts/:id/like`     | Yes                    | Like a post. Returns the new `{ count, liked }`                                                                                            |
| DELETE | `/api/posts/:id/like`     | Yes                    | Take the like back. Returns the new `{ count, liked }`                                                                                     |
| GET    | `/api/posts/:id/comments` | -                      | Oldest comments first, with their author, and `total` for all of the post's comments. `?limit=` (1-50, default 20) and `?cursor=`          |
| POST   | `/api/posts/:id/comments` | Yes                    | Comment on a post. `{ content }`                                                                                                           |
| DELETE | `/api/comments/:id`       | Comment or post author | Delete a comment                                                                                                                           |
| GET    | `/api/health`             | -                      | `200` when the database is reachable, `503` when it isn't                                                                                  |

Sessions are stored in the database and identified by an `HttpOnly`, `SameSite=Lax` cookie.

A category is one of `tech`, `food`, `travel`, `books` and `life`. Any other value gets a `400`, on the list as well as on a post.

The post list is paged with a cursor: each response has a `nextCursor`, and passing it back as `?cursor=` returns the next page (`null` means there are no more). Editing or deleting someone else's post returns `404`, the same as a post that doesn't exist. A post's URL slug is made from its title when it's created and doesn't change when the title is edited.

Comments are paged the same way. Deleting a comment you can't delete returns `404`, like a comment that doesn't exist.

Liking and unliking are idempotent: sending either twice has the same effect as sending it once. The database allows one like per user per post (the primary key is the pair), so two likes sent at the same moment still count once.

## Deployment

The app runs on [Vercel](https://vercel.com), where the API routes run as serverless functions, and the database is Postgres on [Neon](https://neon.tech). Both are in Frankfurt (`fra1` in `vercel.json`): every page talks to the database, so the distance between the two matters more than the distance to the visitor.

GitHub Actions deploys every push to `main`, but only once lint, the tests and the build have passed (`.github/workflows/ci.yml`):

1. Apply new migrations to the production database with `prisma migrate deploy`.
2. Build with the production settings stored in Vercel (`vercel pull`, `vercel build`).
3. Upload that build and make it live (`vercel deploy --prebuilt --prod`).
4. Call `/api/health` on the live site. It also queries the database, so a broken connection fails the run.

`main` is protected: a pull request can only be merged once "Lint, test and build" has passed, and that applies to admins too. [CI/CD in action](docs/ci-cd-demo.md) follows one change through all of it, with screenshots, including a failing check that blocked the merge.

Vercel's own deployments from Git are turned off in `vercel.json`, so this workflow is the only way code reaches production. Migrations run before the new version goes live, while the old one is still serving requests, so a migration must not remove anything the live version still uses.

The app connects through Neon's pooled connection string, which suits serverless functions that open many short-lived connections. Migrations use the direct one.

### Setting it up

1. **Neon:** create a project in AWS Frankfurt (`eu-central-1`) and copy two connection strings: the pooled one and the direct one.
2. **Vercel:** run `npx vercel login`, then `npx vercel link` in the project folder. That creates the Vercel project and writes its ids to `.vercel/project.json`, which isn't committed. In the project's settings, add an environment variable `DATABASE_URL` for Production, set to the pooled connection string.
3. **Vercel token:** create one under Account Settings, Tokens.
4. **GitHub:** under the repository's Settings, Secrets and variables, Actions, add:
   - the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (the last two are `orgId` and `projectId` in `.vercel/project.json`), and `DIRECT_DATABASE_URL` (the direct connection string)
   - the variable `PRODUCTION_URL`, the site's address, such as `https://blog-platform.vercel.app`
5. **Branch protection:** under Settings, Branches, add a rule for `main` that requires the "Lint, test and build" status check, and tick "Do not allow bypassing the above settings".

The next push to `main` deploys. Runs and their deployments show under the repository's Actions tab and in the Deployments list on its main page.

## Tests

```bash
npm test             # everything; needs the Docker database running
npm run test:unit    # only the tests that don't touch the database
```

There are three kinds of test: unit tests (plain functions and the Redux slices), component tests (forms, lists and menus rendered in jsdom with React Testing Library) and database tests (API routes and services against a real Postgres).

CI runs them with coverage (`npm run test:coverage`) and fails if lines, functions, branches or statements drop below 80%. The code is currently at about 98% of lines and 92% of branches.

Database tests run against a separate `blog_test` database, which is created and migrated automatically and emptied before each test. Set `TEST_DATABASE_URL` to use a different one; its name must end in `_test`.

## Scripts

| Script                            | Description                                                       |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                     | Start the dev server                                              |
| `npm run build` / `npm start`     | Production build / serve it                                       |
| `npm run lint`                    | ESLint                                                            |
| `npm run format` / `format:check` | Prettier                                                          |
| `npm run typecheck`               | Generate route types and run `tsc`                                |
| `npm test`                        | All tests (`test:unit`, `test:watch` and `test:coverage` too)     |
| `npm run db:migrate`              | Apply migrations, or create a new one after changing the schema   |
| `npm run db:generate`             | Regenerate the Prisma client (also runs automatically on install) |
| `npm run db:studio`               | Browse and edit the database in Prisma Studio                     |

## Project structure

```
docs/             system design, and CI/CD in action with screenshots
prisma/           schema and migrations
src/app/          pages and API route handlers
src/components/   shared UI: form fields, buttons, menus, the site header
src/features/     one folder per feature, with its Redux slice, components and tests
src/store/        the Redux store and typed hooks
src/lib/          code shared by the browser and the server, such as validation schemas
src/server/       server-only code: database client, auth, API error handling and validation
src/generated/    Prisma client, generated on install and not committed
test/             test setup and helpers
```
