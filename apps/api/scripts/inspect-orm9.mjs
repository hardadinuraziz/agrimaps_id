import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Try calling query with no args
try {
  const r = await db.query();
  console.log('query() OK:', r);
} catch (e) {
  console.log('query() ERR:', e.message);
}

// Try query with a callback
try {
  const r = await db.query((sql) => sql`SELECT 1 as one`);
  console.log('query(cb) OK:', r);
} catch (e) {
  console.log('query(cb) ERR:', e.message);
}

// Try execute with a prepared statement
try {
  const r = await db.execute('SELECT 1 as one');
  console.log('execute(str) OK:', r);
} catch (e) {
  console.log('execute(str) ERR:', e.message);
}

// Try raw
try {
  const r = await db.raw`SELECT 1 as one`;
  console.log('raw OK:', r);
} catch (e) {
  console.log('raw ERR:', e.message);
}

await db.close();