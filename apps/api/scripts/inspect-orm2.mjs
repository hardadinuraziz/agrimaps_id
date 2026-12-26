import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

const plan = db.orm.public.Plan;
const allMethods = Object.getOwnPropertyNames(plan);
console.log('PLAN METHODS:', allMethods);

// Try findFirst
try {
  const first = await plan.findFirst();
  console.log('findFirst OK:', first);
} catch (e) {
  console.log('findFirst ERR:', e.message);
}

// Try findMany
try {
  const many = await plan.findMany();
  console.log('findMany OK:', many);
} catch (e) {
  console.log('findMany ERR:', e.message);
}

// Try findUnique
try {
  const u = await plan.findUnique({ where: { key: 'free' } });
  console.log('findUnique OK:', u);
} catch (e) {
  console.log('findUnique ERR:', e.message);
}

// Try raw SQL
try {
  const rows = await db`\`Plan\``.count();
  console.log('raw count OK:', rows);
} catch (e) {
  console.log('raw count ERR:', e.message);
}

await db.close();