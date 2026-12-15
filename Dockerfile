
# -----------------------------------------------
# Base
# -----------------------------------------------
FROM oven/bun:1 AS base

WORKDIR /app

# -----------------------------------------------
# Dependencies
# -----------------------------------------------
FROM base AS deps

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

# -----------------------------------------------
# Migration
# -----------------------------------------------
FROM deps AS migrator

WORKDIR /app

ENV NODE_ENV=production

COPY . .

CMD ["bun", "run", "db:migrate"]

# -----------------------------------------------
# Development
# -----------------------------------------------
FROM deps AS development

WORKDIR /app

ENV NODE_ENV=development

COPY . .

EXPOSE 3000

CMD ["bun", "run", "dev", "--hostname", "0.0.0.0"]

# -----------------------------------------------
# Build
# -----------------------------------------------
FROM deps AS builder

COPY . .

ENV NODE_ENV=production

RUN bun run build

# -----------------------------------------------
# Production
# -----------------------------------------------
FROM oven/bun:1-slim AS production

WORKDIR /app

ENV NODE_ENV=production

# Copy standalone build
COPY --from=builder /app/.next/standalone ./

# Copy static assets
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["bun", "server.js"]
