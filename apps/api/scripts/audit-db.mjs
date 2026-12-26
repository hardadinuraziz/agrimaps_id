import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson(contractJson);
const db = postgres({ contract });
await db.connect({ url: process.env.DATABASE_URL });

const plans = await db.orm.public.Plan.findMany();
console.log('PLANS:', plans.length);
for (const p of plans) {
  console.log(' ', p.key, p.name, p.billingUnit, p.isActive, JSON.stringify(p.features), JSON.stringify(p.limits));
}

const prices = await db.orm.public.PlanPrice.findMany();
console.log('PLAN_PRICES:', prices.length);
for (const p of prices) {
  console.log(' ', p.planId, p.currency, p.interval, p.amount, p.isActive);
}

const ent = await db.orm.public.Entitlement.findMany();
console.log('ENTITLEMENTS:', ent.length);
for (const e of ent) {
  console.log(' ', e.key, e.name);
}

const pe = await db.orm.public.PlanEntitlement.findMany();
console.log('PLAN_ENTITLEMENTS:', pe.length);

const sub = await db.orm.public.Subscription.findMany();
console.log('SUBSCRIPTIONS:', sub.length);

const fe = await db.orm.public.FinanceEntity.findMany();
console.log('FINANCE_ENTITIES:', fe.length);
for (const e of fe) {
  console.log(' ', e.key, e.scope, e.organizationId);
}

const inv = await db.orm.public.InventoryItem.findMany({ take: 3 });
console.log('INVENTORY SAMPLE:', inv.length);

await db.close();