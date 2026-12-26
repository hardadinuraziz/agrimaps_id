import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

const plan = db.orm.public.Plan;

// Try the fluent API
try {
  const result = await plan.first();
  console.log('first OK:', result);
} catch (e) {
  console.log('first ERR:', e.message);
}

try {
  const result = await plan.limit(5).all();
  console.log('all OK:', result);
} catch (e) {
  console.log('all ERR:', e.message);
}

try {
  const result = await plan.where({ key: 'free' }).first();
  console.log('where+first OK:', result);
} catch (e) {
  console.log('where+first ERR:', e.message);
}

await db.close();