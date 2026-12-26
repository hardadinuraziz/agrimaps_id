import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

console.log('ORM KEYS:', Object.keys(db.orm).slice(0, 10));
console.log('PUBLIC KEYS:', Object.keys(db.orm.public).slice(0, 10));
console.log('PLAN TYPE:', typeof db.orm.public.Plan);
if (db.orm.public.Plan) {
  console.log('PLAN METHODS:', Object.getOwnPropertyNames(db.orm.public.Plan).slice(0, 20));
}

await db.close();