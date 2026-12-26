import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Check the plan's ctx.runtime more carefully
const plan = db.orm.public.Plan;
const runtime = plan.ctx.runtime;

console.log('runtime keys:', Object.keys(runtime));
console.log('runtime.query type:', typeof runtime.query);
console.log('runtime.execute type:', typeof runtime.execute);
console.log('runtime.prepare type:', typeof runtime.prepare);
console.log('runtime.connection type:', typeof runtime.connection);

// Check the connection
if (runtime.connection) {
  console.log('connection keys:', Object.keys(runtime.connection));
  console.log('connection.query type:', typeof runtime.connection.query);
  console.log('connection.execute type:', typeof runtime.connection.execute);
  console.log('connection.connect type:', typeof runtime.connection.connect);
}

// Try using the connection directly
if (runtime.connection) {
  try {
    const r = await runtime.connection.execute('SELECT 1 as one');
    console.log('connection.execute OK:', r);
  } catch (e) {
    console.log('connection.execute ERR:', e.message);
  }
  
  try {
    const r = await runtime.connection.query('SELECT 1 as one');
    console.log('connection.query OK:', r);
  } catch (e) {
    console.log('connection.query ERR:', e.message);
  }
}

await db.close();