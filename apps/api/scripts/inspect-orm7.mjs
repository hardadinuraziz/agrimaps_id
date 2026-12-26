import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

console.log('query type:', typeof db.query);
console.log('execute type:', typeof db.execute);

// Try execute with a string
try {
  const r = await db.execute('SELECT 1 as one');
  console.log('execute OK:', r);
} catch (e) {
  console.log('execute ERR:', e.message);
}

// Try prepared
try {
  const r = await db.prepare('SELECT 1 as one').execute();
  console.log('prepare.execute OK:', r);
} catch (e) {
  console.log('prepare.execute ERR:', e.message);
}

// Try context
console.log('context type:', typeof db.context);
console.log('context keys:', db.context ? Object.keys(db.context) : null);

await db.close();