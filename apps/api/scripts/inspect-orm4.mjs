import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

// Check if the ORM is lazy-loaded - try accessing after connect
console.log('ORM KEYS:', Object.keys(db.orm));
console.log('PUBLIC KEYS:', Object.keys(db.orm.public));

// Try to access Plan via different paths
const plan = db.orm.public.Plan;
console.log('PLAN modelName:', plan.modelName);
console.log('PLAN tableName:', plan.tableName);

// Check if there's a find method on the prototype
const proto = Object.getPrototypeOf(plan);
console.log('PROTO KEYS:', Object.getOwnPropertyNames(proto));
console.log('PROTO2 KEYS:', Object.getOwnPropertyNames(Object.getPrototypeOf(proto)));

// Check state
console.log('PLAN state type:', typeof plan.state);
console.log('PLAN state keys:', plan.state ? Object.keys(plan.state) : null);

await db.close();