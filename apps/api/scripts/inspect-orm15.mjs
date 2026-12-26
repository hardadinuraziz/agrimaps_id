import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Check the plan's ctx.runtime.connection more carefully
const plan = db.orm.public.Plan;
const runtime = plan.ctx.runtime;

// Try calling connection()
try {
  const conn = runtime.connection();
  console.log('connection() OK:', conn);
  console.log('conn keys:', Object.keys(conn));
  console.log('conn.query type:', typeof conn.query);
  console.log('conn.execute type:', typeof conn.execute);
  
  if (typeof conn.execute === 'function') {
    const r = await conn.execute('SELECT 1 as one');
    console.log('conn.execute OK:', r);
  }
  if (typeof conn.query === 'function') {
    const r = await conn.query('SELECT 1 as one');
    console.log('conn.query OK:', r);
  }
} catch (e) {
  console.log('connection() ERR:', e.message);
}

await db.close();