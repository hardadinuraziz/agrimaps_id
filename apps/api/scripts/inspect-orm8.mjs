import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

// Try the sql tagged template
try {
  const r = await db.sql`SELECT 1 as one`;
  console.log('sql OK:', r);
} catch (e) {
  console.log('sql ERR:', e.message);
}

// Try with a prepared statement object
try {
  const r = await db.prepare('SELECT 1 as one', { map: () => ({}) }).execute();
  console.log('prepare OK:', r);
} catch (e) {
  console.log('prepare ERR:', e.message);
}

// Try query with a callback
try {
  const r = await db.query((sql) => sql`SELECT 1 as one`);
  console.log('query OK:', r);
} catch (e) {
  console.log('query ERR:', e.message);
}

await db.close();