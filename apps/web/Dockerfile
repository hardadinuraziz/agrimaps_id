FROM node:22-alpine

WORKDIR /app

# Install corepack and pnpm
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

# Copy workspace manifests and lockfile
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json ./apps/web/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/validation/package.json ./packages/validation/

# Install workspace dependencies for building and serving web
RUN pnpm install --frozen-lockfile --filter web...

# Copy web source and configuration
COPY apps/web/src ./apps/web/src
COPY apps/web/public ./apps/web/public
COPY apps/web/next.config.js apps/web/tsconfig.json ./apps/web/

# Build the Next.js production bundle
RUN pnpm --dir apps/web build

EXPOSE 3001

CMD ["pnpm", "--dir", "apps/web", "start"]
