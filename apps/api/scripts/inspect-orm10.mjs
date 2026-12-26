import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Check the context
console.log('context keys:', Object.keys(db.context));

// Check if there's a sql helper
console.log('context.sql type:', typeof db.context.sql);

// Try using the context directly
try {
  const r = await db.context.sql`SELECT 1 as one`;
  console.log('context.sql OK:', r);
} catch (e) {
  console.log('context.sql ERR:', e.message);
}

// Check the runtime
console.log('runtime type:', typeof db.runtime);
console.log('runtime keys:', db.runtime ? Object.keys(db.runtime) : null);

// Try using runtime
try {
  const r = await db.runtime.sql`SELECT 1 as one`;
  console.log('runtime.sql OK:', r);
} catch (e) {
  console.log('runtime.sql ERR:', e.message);
}

// Check contract
console.log('contract type:', typeof db.contract);
console.log('contract keys:', db.contract ? Object.keys(db.contract) : null);

await db.close();