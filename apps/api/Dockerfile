FROM node:22-alpine

WORKDIR /app

# Install corepack and pnpm
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

# Copy workspace manifests and lockfile
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/validation/package.json ./packages/validation/

# Install workspace dependencies required to build and run the API
RUN pnpm install --frozen-lockfile --filter api...

# Copy API source, scripts, configs, and Prisma schema
COPY apps/api/src ./apps/api/src
COPY apps/api/scripts ./apps/api/scripts
COPY apps/api/nest-cli.json apps/api/tsconfig.json apps/api/tsconfig.build.json apps/api/prisma.config.ts ./apps/api/
COPY database/prisma ./database/prisma

# Compile NestJS production bundle (uses committed database/prisma contract)
RUN pnpm --dir apps/api build

EXPOSE 3000

CMD ["node", "apps/api/dist/main"]
