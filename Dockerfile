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
# Development
# -----------------------------------------------
FROM deps AS development

WORKDIR /app

# Ensure development dependencies are installed
ENV NODE_ENV=development

RUN bun install --frozen-lockfile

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
