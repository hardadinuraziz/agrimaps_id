import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const localRequire = createRequire(import.meta.url);
const ormRequire = createRequire(localRequire.resolve('@prisma/orm-postgres/package.json'));
const pg = ormRequire('pg');

const appDir = process.cwd();
const rootDir = path.resolve(appDir, '../..');
const prismaBin = path.join(appDir, 'node_modules', 'prisma', 'dist', 'prisma.js');
const bootstrapSqlPath = path.join(rootDir, 'database', 'prisma', 'migrations', 'bootstrap-postgis-safe.sql');

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const parsed = {};
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.replace(/^\uFEFF/, '').trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    parsed[key] = value;
  }

  return parsed;
}

const env = {
  ...readEnvFile(path.join(rootDir, '.env')),
  ...readEnvFile(path.join(appDir, '.env')),
  ...process.env,
};

const databaseUrl = env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is missing. Set it in apps/api/.env or the workspace .env before running Prisma workflow commands.');
}

const command = process.argv[2] ?? 'emit';
const commandArgs = process.argv.slice(3);
const baseArgs = ['--config', 'prisma.config.ts'];

function runPrismaCli(cliArgs) {
  const result = spawnSync(process.execPath, [prismaBin, ...cliArgs], {
    cwd: appDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (typeof result.status === 'number' && result.status !== 0) {
    process.exit(result.status);
  }
}

async function applyPostgisSafeBootstrapIfEmpty() {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const res = await client.query('SELECT to_regclass(\'public."User"\') AS user_table');
    if (!res.rows[0]?.user_table && fs.existsSync(bootstrapSqlPath)) {
      console.log('Bootstrapping empty database with PostGIS-safe additive schema...');
      const sql = fs.readFileSync(bootstrapSqlPath, 'utf8');
      await client.query(sql);
      console.log('Schema tables created. Signing database contract...');
    } else {
      console.log('Database tables already exist; verifying and signing contract...');
    }
  } finally {
    await client.end();
  }

  runPrismaCli(['db', 'sign', ...baseArgs, '--db', databaseUrl, '--no-advance-ref']);
}

switch (command) {
  case 'emit':
    runPrismaCli(['contract', 'emit', ...baseArgs, ...commandArgs]);
    break;
  case 'verify':
    runPrismaCli(['db', 'verify', ...baseArgs, '--db', databaseUrl, ...commandArgs]);
    break;
  case 'sign':
    runPrismaCli(['db', 'sign', ...baseArgs, '--db', databaseUrl, '--no-advance-ref', ...commandArgs]);
    break;
  case 'status':
    runPrismaCli(['migration', 'status', ...baseArgs, '--db', databaseUrl, ...commandArgs]);
    break;
  case 'plan':
    runPrismaCli(['migration', 'plan', ...baseArgs, '--name', commandArgs[0] ?? 'initial-schema', ...commandArgs.slice(1)]);
    break;
  case 'apply':
    await applyPostgisSafeBootstrapIfEmpty();
    break;
  case 'update':
    runPrismaCli(['db', 'update', ...baseArgs, '--db', databaseUrl, ...commandArgs]);
    break;
  default:
    console.error('Usage: prisma-workflow.mjs <emit|verify|sign|status|plan|apply|update> [args]');
    process.exit(1);
}
