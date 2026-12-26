import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Use the plan's ctx.runtime to query
const plan = db.orm.public.Plan;
const runtime = plan.ctx.runtime;

// Try using runtime.query
try {
  const r = await runtime.query((sql) => sql`SELECT 1 as one`);
  console.log('runtime.query OK:', r);
} catch (e) {
  console.log('runtime.query ERR:', e.message);
}

// Try using runtime.execute
try {
  const r = await runtime.execute('SELECT 1 as one');
  console.log('runtime.execute OK:', r);
} catch (e) {
  console.log('runtime.execute ERR:', e.message);
}

// Try using runtime.prepare
try {
  const r = await runtime.prepare('SELECT 1 as one', { map: () => ({}) }).execute();
  console.log('runtime.prepare.execute OK:', r);
} catch (e) {
  console.log('runtime.prepare.execute ERR:', e.message);
}

// Try using the plan's collection methods
try {
  const r = await plan.limit(5).all();
  console.log('plan.all OK:', r);
} catch (e) {
  console.log('plan.all ERR:', e.message);
}

// Try using the plan's first method
try {
  const r = await plan.first();
  console.log('plan.first OK:', r);
} catch (e) {
  console.log('plan.first ERR:', e.message);
}

await db.close();