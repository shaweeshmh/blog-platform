FROM node:24-alpine AS base
WORKDIR /app
# Tells the build to make a standalone server and to render the post list on
# request instead of baking it into the image (see src/app/page.tsx).
ENV SELF_HOSTED=1 NEXT_TELEMETRY_DISABLED=1

# Dependencies, with the Prisma schema so the client is generated on install.
# The migrate service in docker-compose.yml runs from this stage, since it
# needs the Prisma CLI and the migrations.
FROM base AS deps
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS builder
COPY . .
RUN npm run build

# Only the standalone server and the static files: no source, no dev
# dependencies, no build tools.
FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
