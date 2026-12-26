import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });
await db.connect({ url: process.env.DATABASE_URL });

// Check the contract domain for the Plan collection
console.log('contract.domain keys:', Object.keys(contract.domain));
console.log('contract.domain length:', contract.domain.length);

// Check the roots
console.log('contract.roots keys:', Object.keys(contract.roots));

// Check the storage
console.log('contract.storage type:', typeof contract.storage);
console.log('contract.storage keys:', contract.storage ? Object.keys(contract.storage) : null);

// Check the execution
console.log('contract.execution type:', typeof contract.execution);
console.log('contract.execution keys:', contract.execution ? Object.keys(contract.execution) : null);

// Check capabilities
console.log('contract.capabilities type:', typeof contract.capabilities);
console.log('contract.capabilities keys:', contract.capabilities ? Object.keys(contract.capabilities) : null);

// Check the orm structure more deeply
console.log('orm keys:', Object.keys(db.orm));
console.log('orm.public keys:', Object.keys(db.orm.public));

// Try to access Plan via the contract
const plan = db.orm.public.Plan;
console.log('plan.ctx keys:', Object.keys(plan.ctx));

// Try using the plan's state
console.log('plan.state keys:', Object.keys(plan.state));

// Try the plan's ctx.runtime
console.log('plan.ctx.runtime type:', typeof plan.ctx.runtime);
console.log('plan.ctx.runtime keys:', plan.ctx.runtime ? Object.keys(plan.ctx.runtime) : null);

// Try the plan's ctx.context
console.log('plan.ctx.context type:', typeof plan.ctx.context);
console.log('plan.ctx.context keys:', plan.ctx.context ? Object.keys(plan.ctx.context) : null);

await db.close();