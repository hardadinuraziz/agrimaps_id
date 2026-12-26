import 'dotenv/config';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as orm, prisma7Schema } from '@prisma/orm-postgres/config';

const ormConfig = orm({
  contract: prisma7Schema('../../database/prisma/schema.prisma'),
  db: {
    connection: process.env.DATABASE_URL || '',
  },
  migrations: {
    dir: 'database/prisma/migrations/app',
    module: '@prisma/orm-postgres/migration',
  },
});
(ormConfig.contract as Record<string, unknown>).typesModule = '@prisma/orm-postgres/contract/types';

const prismaConfig: Record<string, unknown> = definePrismaConfig({
  orm: ormConfig,
  skills: {
    agents: [],
  },
});

export default prismaConfig;
