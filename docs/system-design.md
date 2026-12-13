# System design

How the blogging platform is built, how its parts work together and why it's built this way. Setup steps, the full list of pages and API endpoints, and the detailed caching rules are in the [README](../README.md).

Live site: https://blog-platform-five-mocha.vercel.app

## 1. Overview

Anyone can browse the posts and read them. After registering or logging in, users can write posts, edit and delete their own, like posts and comment on them. Every post is filed under a category, and each category has its own page. The author of a post can also delete comments on it.

It's one Next.js application: the pages and the REST API are deployed together to Vercel, and the data is in PostgreSQL on Neon. GitHub Actions checks every change and deploys `main`.

## 2. Architecture

```mermaid
flowchart LR
  subgraph browser["Browser"]
    ui["React components"] <--> store["Redux store<br/>session, posts, likes, comments"]
  end

  subgraph vercel["Next.js on Vercel, Frankfurt"]
    pages["Pages<br/>server components"]
    cached["Cached reads<br/>src/server/posts/cache.ts"]
    api["API route handlers<br/>serverless functions"]
    services["Services<br/>src/server"]
    pages --> cached --> services
    api --> services
    services -. "post changed" .-> cached
  end

  db[("PostgreSQL on Neon<br/>Frankfurt")]

  ui -- "page requests" --> pages
  store -- "REST, JSON" --> api
  services -- "Prisma" --> db
```

On the server, a request passes through three layers:

- **Route handlers** (`src/app/api`) deal with HTTP: they validate the input, find out who is signed in, call a service and send back JSON.
- **Services** (`src/server`) hold the rules: who may change what, how slugs and excerpts are made, what a duplicate means. They know nothing about HTTP or Next.js, so they're tested on their own.
- **Prisma** sends the queries to Postgres.

Pages don't call the API. They read through cached functions, so most page views never reach the database. In the browser, each page's first render arrives as HTML from the server, and React takes over from there. Everything after that (loading more posts, logging in, writing, liking, commenting) goes through Redux thunks that call the REST API.

**Why one Next.js app instead of a separate API server.** Next.js route handlers run on Node, so the API is a Node backend that happens to be deployed with the pages. That gives one repository, one deployment, and validation schemas and types shared by the forms and the API. On Vercel each route handler runs as a serverless function. The cost is that the API can't be scaled or released on its own. If it ever had to be, the services could move behind an Express or NestJS server unchanged, because they don't depend on Next.js.

## 3. Components

| Part             | Where                                    | Job                                                                                                                 |
| ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Pages            | `src/app`                                | Server components. Read data through the cached functions and render HTML. The editor pages check the session here. |
| API routes       | `src/app/api`                            | REST endpoints: validate, call a service, return JSON.                                                              |
| Route decorators | `src/server/api`                         | `withErrorHandling` turns errors into JSON responses; `withAuth` rejects anonymous requests and passes on the user. |
| Services         | `src/server/posts`, `src/server/auth`    | The rules, and every database query.                                                                                |
| Events and cache | `src/server/posts/events.ts`, `cache.ts` | Services announce changes; a listener clears the cached data they affect.                                           |
| Redux store      | `src/store`, `src/features/*/*-slice.ts` | Browser state: the session, the post lists, likes and comment threads. Thunks call the API.                         |
| Shared code      | `src/lib`                                | Zod schemas and helpers used by both the browser and the server.                                                    |
| Database client  | `src/server/db.ts`                       | The single Prisma client.                                                                                           |

Code is grouped by feature: `src/features/posts`, `auth`, `likes` and `comments` each hold their slice, components and tests together.

## 4. Data model

```mermaid
erDiagram
  User ||--o{ Session : "signs in with"
  User ||--o{ Post : writes
  User ||--o{ Like : gives
  User ||--o{ Comment : writes
  Post ||--o{ Like : receives
  Post ||--o{ Comment : has

  User {
    string id PK
    string email UK
    string name
    string passwordHash
  }
  Session {
    string id PK "SHA-256 of the token"
    string userId FK
    datetime expiresAt
  }
  Post {
    string id PK
    string slug UK
    string title
    string content
    enum category "tech, food, travel, books or life"
    string authorId FK
    datetime createdAt
  }
  Like {
    string userId PK, FK
    string postId PK, FK
  }
  Comment {
    string id PK
    string postId FK
    string authorId FK
    string content
    datetime createdAt
  }
```

PostgreSQL fits because the data is relational: users have posts, posts have likes and comments, and the list needs joins and counts. Rules that must hold even when two requests arrive at the same moment are enforced by the database, not only by code that checks first:

- **Unique email.** Registering doesn't ask "does this email exist?" first, since two sign-ups at once could both pass that check. The unique index decides, and the losing request gets a `409`.
- **Unique slug.** A slug is the title plus a random suffix (`hello-world-3f9a1c2e`), so it's unique without a lookup. It stays the same when the title is edited, so shared links keep working.
- **One like per user per post.** The primary key of `Like` is the pair `(userId, postId)`, and likes are inserted with `ON CONFLICT DO NOTHING`, so a double click or a retried request still counts once.
- **A known category.** `category` is a Postgres enum, so the database refuses any other value. The browser can't import the database's list, so `src/lib/categories.ts` has its own, and a test checks the two match. The migration gave posts written before categories existed the default, Life, which also keeps the previous version of the app working while a deploy finishes. The API still requires a category on every new post.
- **Cascading deletes.** Deleting a user or a post removes their sessions, posts, likes and comments.

Every index matches a query. `Post(createdAt)` serves the newest-first list, and `Post(category, createdAt)` a category's list. `Like(postId)` counts a post's likes, since the primary key starts with `userId` and can't help there. `Comment(postId, createdAt, id)` is the exact order comments are listed in, so Postgres reads them straight from the index, already sorted. Postgres doesn't index foreign keys by itself, so the columns that find a user's rows have their own indexes, which keeps deleting a user fast.

Schema changes are Prisma migrations in `prisma/migrations`, applied by the pipeline before each deployment.

## 5. Data flow

### Reading posts

1. On Vercel the home page and each category's page are prerendered at build time. They read the newest 10 posts (in that category) through a cached function, so visitors are served the stored copy. (The Docker image renders the lists on request instead; see section 9.)
2. The browser gets the HTML, and the list component hands the posts to Redux, which keeps each list for the whole visit. The posts are stored once and shared by the lists, so an edited post changes everywhere. Each list remembers the oldest post it has loaded, and doesn't show older posts another list brought in until its own pages reach them, so it never skips the posts in between.
3. "Load more" calls `GET /api/posts?cursor=<cursor>`, with `&category=<slug>` on a category's page. The cursor is the last post's date and id, and the next page is the posts older than that. Unlike skipping rows with `OFFSET`, this stays fast at any depth, never repeats a post when new ones are added meanwhile, and still works if the post the page ended on is deleted.
4. The pages of the newest 10 posts are prerendered at build time too (`generateStaticParams`). Any other post page is built on its first visit: that reader gets the page's skeleton straight away while the post streams in, and the finished page is stored, so later visitors get it whole from the cache. Either way the stored page includes the first 20 comments and is rebuilt when the post or its comments change. The Docker image and a build with no posts yet list a placeholder slug instead, because Next needs at least one; it shows "not found". The parts that depend on who's looking (whether you liked it, the Edit and Delete buttons) are loaded in the browser, so the cached page is the same for everyone.

### Signing in

1. The login form checks the input with the same Zod schema the API uses, then sends `POST /api/auth/login`.
2. The service compares the password with its bcrypt hash. For an unknown email it still runs a comparison and returns the same message, so neither the answer nor its timing reveals which emails have accounts.
3. A random 256-bit token is created. Only its SHA-256 hash is stored in `Session`; the token itself goes into an `HttpOnly`, `SameSite=Lax` cookie that lasts 30 days.
4. On every page load the store asks `GET /api/auth/me` who is signed in, and the header waits for that answer instead of flashing "Log in". Logging out deletes the session row, so the session ends immediately on the server too.

### Editing a post

```mermaid
sequenceDiagram
  actor Author
  participant Form as Post form
  participant Store as Redux store
  participant Route as PATCH /api/posts/:id
  participant Service as Posts service
  participant DB as Postgres
  participant Cache as Cache listener

  Author->>Form: Save
  Form->>Form: Validate with the shared Zod schema
  Form->>Store: dispatch updatePost with only the changed fields
  Store->>Route: PATCH with the session cookie
  Route->>Route: withAuth finds the user, Zod checks the body
  Route->>Service: updatePost(id, user.id, changes)
  Service->>DB: UPDATE post WHERE id and authorId match
  DB-->>Service: the updated row
  Service->>Cache: notifyPostChange, type updated
  Cache->>Cache: clear the post lists and this post's page
  Service-->>Route: the post
  Route-->>Store: 200 with the post
  Store->>Store: update the post in the list
  Form->>Author: refresh and show the post
```

The ownership check is part of the `UPDATE` itself. If the post belongs to someone else, no row matches, and the API answers `404`, the same as for a post that doesn't exist. There's no gap between checking and writing, and the answer doesn't reveal that the post exists.

The browser keeps its own copies of visited pages, and an API call can't clear them. So the author's change is shown from Redux, and the editor refetches the post page (`router.refresh()`) after saving.

### Liking and commenting

A like is optimistic: the heart changes as soon as it's clicked, then `PUT /api/posts/:id/like` (or `DELETE` to take it back) is sent. Both are idempotent, so sending one twice ends in the same state. If saving fails, the heart changes back and a message explains why. Only one request per post is in flight at a time, so answers can't arrive out of order.

Comments work like the post list: the first page comes with the cached post page, and Redux takes over for "Show more", posting and deleting. A comment can be deleted by its author or by the post's author, and that rule is part of the `DELETE` query.

## 6. Design patterns

### Observer: clearing cached pages when posts change

**Problem.** Pages are cached, so every change (a post created, edited or deleted, a like, a comment) has to clear exactly the cached data it affects. Calling Next.js's `revalidateTag` from each service would spread cache rules over many places, tie the services to Next.js, and every new feature would have to remember to do it.

**Solution.** The services announce what happened, and whoever cares reacts:

```ts
// src/server/posts/service.ts, after the update is saved
notifyPostChange({ type: "updated", slug: post.slug });

// src/server/posts/index.ts
onPostChange(invalidatePostCache);
```

`events.ts` keeps the list of listeners. `invalidatePostCache` in `cache.ts` decides what each change clears:

| Change                        | Cleared                       | When                                                    |
| ----------------------------- | ----------------------------- | ------------------------------------------------------- |
| Post created, edited, deleted | The list and that post's page | Before the next request, so the author sees it          |
| Like or unlike                | The list (it shows counts)    | In the background: the next visitor still gets the copy |
| Comment added or deleted      | That post's comments          | Before the next request                                 |
| Comment added or deleted      | The list (comment counts)     | In the background                                       |

**Why this pattern.** The services don't know who's listening, so their tests run without Next.js, and a new reaction (a search index, email notifications) is one more listener with no change to the services. A listener that throws is logged and skipped: the change is already saved, so the request still succeeds.

**Trade-off.** Listeners run in the same process, right after the change. That's fine for clearing the cache, because `revalidateTag` clears Vercel's shared cache, not just the one instance. Work that is slow or must not be lost, like sending emails, would go through a queue instead.

### Decorator: `withErrorHandling` and `withAuth`

**Problem.** Every endpoint needs the same error responses, and most need a signed-in user. Writing a `try`/`catch` and a session lookup in each handler repeats code, and one forgotten copy means an unprotected route or a raw 500.

**Solution.** Functions that take a route handler and return it with extra behaviour:

```ts
export const PATCH = withErrorHandling(
  withAuth<Context>(async (request, { params, user }) => {
    const { id } = await params;
    const input = await parseBody(request, updatePostSchema);
    const post = await updatePost(id, user.id, input);
    return NextResponse.json({ post });
  }),
);
```

Handlers only throw (`NotFoundError`, `ConflictError` and so on). `withErrorHandling` turns those, and known database errors, into a status code and the standard JSON error. Anything unexpected is logged and answered with a plain `500` that reveals nothing. `withAuth` looks up the session, answers `401` without one, and hands the handler the user. Only `withAuth` adds `user` to the handler's arguments, so a handler that forgets it can't read a user at all: TypeScript stops it.

**Why not middleware.** Next.js middleware (`proxy.ts`) can't pass the user to the handler with types, and it protects URL patterns defined far from the routes. With decorators, each route shows what protects it.

### Singleton: one Prisma client

**Problem.** Each Prisma client opens its own pool of database connections. In development, Next.js reloads modules on every save, which would create a new client, and a new pool, each time until Postgres ran out of connections.

**Solution.** `src/server/db.ts` creates the client once and keeps it on `globalThis` in development; every module imports that same `db`. The client is also set up to leave out password hashes from every query unless one explicitly asks for them.

The Redux store is the opposite case on purpose: `makeStore()` creates a store per request on the server, because a single shared store would leak one visitor's data into another visitor's page.

## 7. Key decisions and trade-offs

| Decision                                                      | Why                                                                                                            | Trade-off                                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| One Next.js app for pages and API                             | One deployment, shared schemas and types; route handlers are Node                                              | The API can't be scaled or released separately                                               |
| PostgreSQL with Prisma                                        | Relational data with constraints and joins; typed queries and migrations                                       | Schema changes need migrations                                                               |
| Sessions in the database, not JWTs                            | Logging out ends the session immediately, and nothing readable is in the cookie                                | One database lookup per signed-in request                                                    |
| Redux Toolkit rather than Context                             | Several kinds of state with async flows (paging, optimistic likes, stale answers); slices, selectors, DevTools | More setup than Context                                                                      |
| The UI calls the REST API through thunks, not Server Actions  | One API for any client, and post data lives in Redux as the brief asks                                         | The browser's page copies can't be cleared by an API call, so Redux and a refresh cover that |
| Cached pages, cleared on change                               | Most reads never touch the database; changes show on the next request                                          | Invalidation rules to maintain (each one is tested)                                          |
| Shared data cached, per-user data loaded in the browser       | The cached post page is the same for everyone                                                                  | The like button and the author's buttons appear after a short check                          |
| A fixed list of categories, stored as a Postgres enum         | The database and the forms check it without a lookup, and there's nothing to administer                        | Adding a category takes a migration and a code change                                        |
| Cursor pagination                                             | Fast at any depth, stable while new posts arrive                                                               | No jumping straight to page 7                                                                |
| Ownership checked inside the query, `404` for others' content | No gap between check and write; doesn't reveal what exists                                                     | A `403` would be more explicit                                                               |
| Posts and comments are plain text                             | React escapes it, so there's no HTML injection and no sanitizer to maintain                                    | No formatting, links or images in posts                                                      |
| Zod schemas shared by the forms and the API                   | The same rules and messages on both sides, defined once                                                        | Schemas must stay safe to run in the browser                                                 |
| Password strength estimated with zxcvbn, loaded on demand     | Catches guessable passwords that character rules let through; only the sign-up page downloads it               | About 240 KB for that page, and the sign-up schema has to be parsed asynchronously           |
| Vercel and Neon, both in Frankfurt                            | No servers to manage; every page talks to the database, so the two are placed together                         | Deployment uses Vercel-specific commands                                                     |
| Docker image renders the post lists on request                | It's built once and run against any database, so posts baked in at build time would be wrong                   | The Docker home page isn't served as static HTML                                             |

## 8. Validation, errors and security

**Validation.** Every request body and query string is checked with a Zod schema from `src/lib/schemas`. The forms use the same schemas, so users see the same messages before anything is sent. Invalid input gets a `400` with a message per field.

**Errors.** Every error has the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "fields": { "title": ["Title is required"] }
  }
}
```

The codes are `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `NOT_FOUND` (404), `CONFLICT` (409), `UNSUPPORTED_MEDIA_TYPE` (415, for a body that isn't JSON) and `INTERNAL_ERROR` (500). Database errors are translated: a unique-index violation becomes `409`, an update or delete that matched no row becomes `404`. In the browser, `apiRequest` turns the shape into errors the forms can show, and a failed connection gets its own message.

**Edge cases handled**

- Two sign-ups with the same email at the same moment: the unique index lets one through, the other gets `409`.
- Double-clicked or retried likes: the endpoints are idempotent and the primary key allows one like.
- Editing or deleting someone else's post or comment: `404`, decided by the query itself.
- A session that expired while the page was open: the request is treated as signed out, and the comment form keeps the text and says what happened.
- The post or comment a page ended on is deleted, in this tab or by someone else: the cursor holds its date and id rather than pointing at the row, so the next page still starts in the right place.
- A slow session check that answers after the user has already logged in: the older answer is ignored.
- The `?next=` address after login only accepts paths on this site, so the login page can't be used to send people elsewhere.
- Old copies of pages in the browser: a post or comment that arrives twice is kept once, and one deleted in this tab doesn't come back.

**Security**

- New passwords must be hard to guess, not just long. [zxcvbn](https://github.com/zxcvbn-ts/zxcvbn) estimates how many guesses one would take from common passwords, keyboard patterns, repeats, dates and the user's own name and email, and sign-up needs a score of at least 3 out of 4 (about 10^8 guesses). The form shows a strength bar and what to fix while the password is typed, and the API applies the same check. There are no rules about mixing letters, numbers and symbols, following NIST's current guidance: they push people to predictable passwords like `Password1!`.
- Passwords are hashed with bcrypt (cost 12), and password hashes are left out of every query by default.
- Session tokens are 256 random bits, and only their SHA-256 hash is stored, so a leaked sessions table can't be used to log in.
- The session cookie is `HttpOnly` (scripts can't read it), `SameSite=Lax` (other sites can't send requests with it, which blocks CSRF) and `Secure` whenever the site is served over HTTPS, which on Vercel is always. The Docker setup serves plain HTTP on localhost, where a `Secure` cookie can be dropped, so there it's left off.
- A wrong email and a wrong password get the same message and take about the same time.
- Posts and comments are rendered as text, so HTML in them is shown, never run.
- Secrets live only in Vercel and GitHub settings. `.env` is not committed.

## 9. Testing, CI/CD and deployment

**Tests.** Vitest runs three kinds of tests:

- **Unit tests** for plain functions, the Zod schemas and the Redux slices.
- **Component tests** for forms, lists and buttons, rendered with React Testing Library and found by their role and label, the way a user finds them.
- **Database tests** for the API routes and services, against a real Postgres test database that's emptied before each test. They catch what mocks would miss: constraints, cascades and races.

CI measures coverage and fails below 80% of lines, functions, branches or statements; the code is currently at about 98% of lines. The important rules were also checked by breaking them on purpose, for example letting anyone delete a comment, and confirming that a test fails.

**Pipeline** (`.github/workflows/ci.yml`)

```mermaid
flowchart LR
  pr["Pull request"] --> checks
  push["Push to main"] --> checks

  subgraph checks["Lint, test and build"]
    direction LR
    lint["ESLint, Prettier,<br/>TypeScript"] --> test["Tests with coverage,<br/>Postgres service"] --> build["Production build"]
  end

  checks -- "main only, if all passed" --> deploy

  subgraph deploy["Deploy to production"]
    direction LR
    migrate["prisma migrate deploy"] --> vbuild["vercel build"] --> release["vercel deploy --prebuilt"] --> health["GET /api/health"]
  end
```

Pull requests run the checks, and a branch protection rule on `main` stops a pull request from being merged until they pass. Merging into `main` runs them again and then deploys. Vercel's own deployments from Git are turned off, so nothing reaches production without passing the checks. [CI/CD in action](ci-cd-demo.md) shows one change going through it, from a failing check to the live site.

Migrations run before the build, because the build already reads posts and needs the new tables. The old version keeps serving requests until the new one replaces it, so a migration may only add things: removing a column takes two deployments, one that stops using it and one that drops it. The last step calls `/api/health`, which also queries the database, so a broken connection string fails the run instead of being found by a visitor.

**Hosting.** Vercel runs the pages and the API, with each route handler as a serverless function. The database is Postgres on Neon. Both are in Frankfurt: every page reads from the database, so keeping them close matters more than being close to the visitor. Serverless functions open many short-lived connections, so the app connects through Neon's connection pooler, while migrations use a direct connection. Locally, Postgres runs in Docker with `docker compose`.

**Docker.** `docker compose --profile app up --build` runs the whole app without Node.js: Postgres, a one-off container that applies the migrations, and the app, built by a multi-stage `Dockerfile` into a standalone Next.js server that runs as a non-root user (about 300 MB, with no source code or build tools). One difference from Vercel is deliberate. A Vercel deployment is built against the database it will serve, so baking the post list into the home page at build time is safe. A Docker image is built once and then run against any database, and a list baked into it would be wrong: an early version that did this showed "No posts yet" after a restart, with posts in the database. So in the image the lists are rendered on request, still from the cache that post changes clear, and no post pages are prerendered: each is built on its first visit and stored. Building the image needs no database.

## 10. Limitations and next steps

- **No rate limiting.** Login and registration can be tried without limit. Next: a limit per IP address and per account, kept in a shared store such as Redis, since serverless instances don't share memory.
- **Passwords aren't checked against breaches.** zxcvbn knows the most common passwords, not every leaked one. Next: the Pwned Passwords range API, which only needs the first five characters of the password's SHA-1 hash.
- **No email verification or password reset.** Next: hashed, expiring one-time tokens sent by email.
- **Unknown post pages answer `200` on their first visit.** They show the "not found" page and are marked `noindex`, but the status code is sent before the page knows the post is missing, because it's already streaming. The stored result answers `404` after that. Next: look the post up before streaming starts.
- **The Docker image isn't built in CI.** A change could break it without any check failing. Next: build the image as part of the pull request checks.
- **No preview deployments.** Pull requests are tested but not deployed. Next: a Vercel preview for each pull request, with its own Neon database branch.
- **Listeners run in process.** Fine for clearing the cache. Slow work or work that must not be lost, like emails or search indexing, would go through a queue.
- **Growing traffic.** Reads mostly come from the cache, and writes go to a single Postgres database. Next: read replicas, full-text search in Postgres, and images in object storage once posts can have them.
- **Plain-text posts.** Next: Markdown, rendered with a sanitizer.
