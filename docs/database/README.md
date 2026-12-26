# Database Schema

AgriMap AI uses PostgreSQL 17 with PostGIS 3.7, accessed through Prisma ORM 8 contract runtime. The schema lives at `database/prisma/schema.prisma` and the compiled contract at `database/prisma/contract.json`.

## Core models

| Model | Description |
|-------|-------------|
| `User` | Platform users (FARMER, ADMIN, ANALYST) |
| `Organization` | Tenant organizations |
| `Membership` | User ↔ Organization link with role |
| `Farm` | Farm belonging to an organization |
| `Field` | Field belonging to a farm |
| `Plan` | Pricing plan (FREE, PRO, ENTERPRISE) |
| `PlanPrice` | Versioned price (currency, interval, status, effective dates) |
| `Subscription` | User or organization subscription |
| `Invoice` | Invoice record (also used for checkout snapshots) |
| `Payment` | Payment transaction |
| `AddOn` | purchasable add-on |
| `SubscriptionAddOn` | add-on attached to a subscription |
| `FeatureCatalog` | feature definitions |
| `PlanFeature` | features granted by a plan |
| `FinanceEntity` | platform or organization finance scope |
| `JournalEntry` / `JournalEntryLine` | double-entry ledger |
| `Expense` | expense records |
| `BankAccount` / `BankTransaction` | bank data |
| `AccountsReceivable` / `AccountsPayable` | AR/AP |
| `CryptoPayment` / `CryptoTransaction` | cryptocurrency payments |
| `CurrencyRate` / `CryptoConversion` | FX and conversion rates |

## Key enums

- `UserRole`: FARMER, ADMIN, ANALYST
- `MembershipRole`: OWNER, ADMIN, MEMBER, VIEWER
- `BillingPlan`: FREE, PRO, ENTERPRISE
- `SubscriptionStatus`: ACTIVE, TRIAL, PAST_DUE, CANCELLED, EXPIRED, SUSPENDED
- `BillingInterval`: MONTHLY, YEARLY
- `PriceStatus`: DRAFT, PUBLISHED, ARCHIVED
- `PriceType`: STANDARD, CUSTOM, ENTERPRISE_CONTRACT

## Money handling

All monetary values are stored as integers in minor currency units (e.g. IDR sen). Floating point must never be used for financial arithmetic.

## Prisma contract workflow

The API does not use `@prisma/client`. It loads `database/prisma/contract.json` at runtime:

```powershell
corepack pnpm --dir apps/api db:generate   # emit contract.json from schema.prisma
corepack pnpm --dir apps/api db:verify     # verify contract
corepack pnpm --dir apps/api db:migration:plan
```

## Migrations

Migrations live in `database/migrations/`. Do not run destructive database commands without explicit approval.

## Indexes

- `CryptoPayment.txHash` — unique (prevents duplicate blockchain transactions)
- `CryptoTransaction.txHash` — unique
- `CurrencyRate` — unique on `(baseAsset, quoteAsset)`
- Foreign-key indexes on `userId`, `organizationId`, `financeEntityId`

## Data retention

Subscriptions set to `EXPIRED` retain historical data; access becomes read-only.
