# Development Dockerfile with watch support
FROM node:20-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Development stage with nodemon for hot reload
FROM base AS development
RUN apk add --no-cache postgresql-client
RUN pnpm install --frozen-lockfile
EXPOSE 8080

# Production build stage
FROM base AS build
RUN pnpm build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app

# Install PostgreSQL client for migrations
RUN apk add --no-cache postgresql-client

# Install pnpm
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

# Copy package files and install all deps (needed for drizzle-kit migrations)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Copy built application from build stage
COPY --from=build /app/dist ./dist

# Copy migration files and config (needed for running migrations)
COPY src/db/drizzle.config.ts ./src/db/
COPY src/db/migrations ./src/db/migrations
COPY tsconfig.json ./

EXPOSE 8080
CMD ["pnpm", "start"]
