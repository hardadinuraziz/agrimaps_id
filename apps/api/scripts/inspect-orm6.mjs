import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

for (const k of ['sql', 'raw', 'query', 'execute', 'prepare', 'transaction']) {
  console.log(k, typeof db[k]);
}

// Try raw
try {
  const r = await db.raw`SELECT 1 as one`;
  console.log('raw OK:', r);
} catch (e) {
  console.log('raw ERR:', e.message);
}

// Try query
try {
  const r = await db.query`SELECT 1 as one`;
  console.log('query OK:', r);
} catch (e) {
  console.log('query ERR:', e.message);
}

// Try sql
try {
  const r = await db.sql`SELECT 1 as one`;
  console.log('sql OK:', r);
} catch (e) {
  console.log('sql ERR:', e.message);
}

await db.close();