FROM node:22-alpine

WORKDIR /app

# Install corepack and pnpm
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

# Copy workspace manifests and lockfile
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/mobile/package.json ./apps/mobile/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/validation/package.json ./packages/validation/

# Copy mobile source (.dockerignore excludes host node_modules)
COPY apps/mobile ./apps/mobile

# Install workspace dependencies
RUN pnpm install --frozen-lockfile --filter agrimap-mobile...

EXPOSE 8081

CMD ["pnpm", "--dir", "apps/mobile", "start"]
