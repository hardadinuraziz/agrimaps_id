import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

// Check what's on the db object itself
console.log('DB KEYS:', Object.keys(db));
console.log('DB TYPE:', typeof db);

// Check orm structure
console.log('ORM TYPE:', typeof db.orm);
console.log('ORM KEYS:', Object.keys(db.orm));
console.log('PUBLIC TYPE:', typeof db.orm.public);
console.log('PUBLIC KEYS:', Object.keys(db.orm.public));

// Check Plan object prototype chain
const plan = db.orm.public.Plan;
console.log('PLAN proto:', Object.getPrototypeOf(plan)?.constructor?.name);
console.log('PLAN own keys:', Object.getOwnPropertyNames(plan));

// Try the `ctx` property
console.log('PLAN ctx type:', typeof plan.ctx);
console.log('PLAN ctx keys:', plan.ctx ? Object.keys(plan.ctx) : null);

await db.close();