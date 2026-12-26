# Database & Migration Proposal — Enterprise RBAC & Pricing Governance

## Status: PROPOSAL ONLY (no migrations executed)

This document proposes the database schema changes needed for Phase 1 (RBAC) and Phase 2 (Pricing Approval Workflow). **No migration files have been created and no `prisma migrate` commands have been executed.**

---

## 1. New Enums (to be added to Prisma schema)

### PlatformRole
```prisma
enum PlatformRole {
  PLATFORM_SUPER_ADMIN
  BILLING_ADMIN
}
```

### PriceStatus (extend existing)
Add `PENDING_APPROVAL` and `APPROVED` to the existing `PriceStatus` enum (currently: DRAFT, PUBLISHED, ARCHIVED).

---

## 2. New Tables

### 2.1 platform_role_assignment
Maps users to platform-level roles (separate from MembershipRole which is org-level).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | text | NOT NULL | Primary key |
| userId | text | NOT NULL | References User(id) |
| role | PlatformRole | NOT NULL | PLATFORM_SUPER_ADMIN or BILLING_ADMIN |
| assignedBy | text | NOT NULL | User who assigned the role |
| assignedAt | timestamp(3) | NOT NULL | Assignment timestamp |
| revokedAt | timestamp(3) | NULL | Revocation timestamp (null = active) |
| createdAt | timestamp(3) | NOT NULL | Record creation |
| updatedAt | timestamp(3) | NOT NULL | Record update |

**Indexes:**
- Unique index on `(userId, role)` where `revokedAt IS NULL` (one active assignment per role per user)
- Index on `userId` for lookups
- Index on `role` for listing users with a role

**Relations:**
- `userId` → `User(id)` (required)

---

### 2.2 price_approval_request
Tracks the approval lifecycle for price changes.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | text | NOT NULL | Primary key |
| planPriceId | text | NOT NULL | References PlanPrice(id) |
| fromStatus | PriceStatus | NOT NULL | Status before transition |
| toStatus | PriceStatus | NOT NULL | Status after transition |
| requestedBy | text | NOT NULL | User who requested the change |
| approvedBy | text | NULL | User who approved/rejected |
| requestedAt | timestamp(3) | NOT NULL | Request timestamp |
| approvedAt | timestamp(3) | NULL | Approval/rejection timestamp |
| rejectionReason | text | NULL | Reason if rejected |
| effectiveDate | timestamp(3) | NULL | When the price becomes effective |
| scheduledPublishAt | timestamp(3) | NULL | Scheduled publication time |
| createdAt | timestamp(3) | NOT NULL | Record creation |
| updatedAt | timestamp(3) | NOT NULL | Record update |

**Indexes:**
- Index on `planPriceId`
- Index on `requestedBy`
- Index on `toStatus` (for finding pending approvals)

**Relations:**
- `planPriceId` → `PlanPrice(id)` (required)
- `requestedBy` → `User(id)` (required)
- `approvedBy` → `User(id)` (optional)

---

### 2.3 price_audit_log
Immutable audit trail for all pricing changes.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | text | NOT NULL | Primary key |
| planPriceId | text | NOT NULL | References PlanPrice(id) |
| action | text | NOT NULL | CREATE | UPDATE | STATUS_CHANGE | PUBLISH | ARCHIVE |
| actorId | text | NOT NULL | User who made the change |
| oldValues | jsonb | NULL | Previous values |
| newValues | jsonb | NULL | New values |
| createdAt | timestamp(3) | NOT NULL | Change timestamp |

**Indexes:**
- Index on `planPriceId` (for per-price history)
- Index on `actorId` (for user activity)
- Index on `createdAt` (for time-range queries)

**Relations:**
- `planPriceId` → `PlanPrice(id)` (required)
- `actorId` → `User(id)` (required)

---

### 2.4 Existing Table Modifications (no data loss)

#### PlanPrice
Add `createdBy` and `updatedBy` foreign keys to User(id) if not already present with proper constraints. Currently nullable in the contract — make them NOT NULL for new records going forward (backward compatible: existing rows keep NULL).

#### SubscriptionPlanChange
Already has `createdBy` — no changes needed.

---

## 3. Migration Strategy

Since this project uses `@prisma/orm-postgres` with a `contract.json` (no `schema.prisma` file), the migration path depends on how contract.json is generated:

### Option A: If contract.json is generated from schema.prisma
1. Add enums and models to `schema.prisma`
2. Run `prisma migrate dev --name add-platform-rbac`
3. Regenerate `contract.json`
4. Run `prisma generate`

### Option B: If contract.json is hand-maintained or generated externally
1. Create SQL migration files manually
2. Apply via `psql` or migration tool
3. Update `contract.json` to reflect new tables/enums
4. Update `prisma.types.ts` TypeScript interfaces

### Recommended migration SQL (for Option B)
```sql
-- Create enums
CREATE TYPE "PlatformRole" AS ENUM ('PLATFORM_SUPER_ADMIN', 'BILLING_ADMIN');
ALTER TYPE "PriceStatus" ADD VALUE 'PENDING_APPROVAL';
ALTER TYPE "PriceStatus" ADD VALUE 'APPROVED';

-- Create tables
CREATE TABLE "platform_role_assignment" (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "User"(id),
  role "PlatformRole" NOT NULL,
  assignedBy TEXT NOT NULL,
  assignedAt TIMESTAMP(3) NOT NULL DEFAULT now(),
  revokedAt TIMESTAMP(3),
  createdAt TIMESTAMP(3) NOT NULL DEFAULT now(),
  updatedAt TIMESTAMP(3) NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "platform_role_assignment_userId_role_key" 
  ON "platform_role_assignment"(userId, role) 
  WHERE revokedAt IS NULL;

CREATE TABLE "price_approval_request" (
  id TEXT PRIMARY KEY,
  planPriceId TEXT NOT NULL REFERENCES "PlanPrice"(id),
  fromStatus "PriceStatus" NOT NULL,
  toStatus "PriceStatus" NOT NULL,
  requestedBy TEXT NOT NULL REFERENCES "User"(id),
  approvedBy TEXT REFERENCES "User"(id),
  requestedAt TIMESTAMP(3) NOT NULL DEFAULT now(),
  approvedAt TIMESTAMP(3),
  rejectionReason TEXT,
  effectiveDate TIMESTAMP(3),
  scheduledPublishAt TIMESTAMP(3),
  createdAt TIMESTAMP(3) NOT NULL DEFAULT now(),
  updatedAt TIMESTAMP(3) NOT NULL DEFAULT now()
);

CREATE TABLE "price_audit_log" (
  id TEXT PRIMARY KEY,
  planPriceId TEXT NOT NULL REFERENCES "PlanPrice"(id),
  action TEXT NOT NULL,
  actorId TEXT NOT NULL REFERENCES "User"(id),
  oldValues JSONB,
  newValues JSONB,
  createdAt TIMESTAMP(3) NOT NULL DEFAULT now()
);

CREATE INDEX "price_audit_log_planPriceId_idx" ON "price_audit_log"(planPriceId);
CREATE INDEX "price_audit_log_actorId_idx" ON "price_audit_log"(actorId);
CREATE INDEX "price_audit_log_createdAt_idx" ON "price_audit_log"(createdAt);
```

---

## 4. Backward Compatibility

- Existing `UserRole` values (FARMER, ADMIN, ANALYST) unchanged
- Existing `PriceStatus` values (DRAFT, PUBLISHED, ARCHIVED) unchanged
- Existing `@Roles('ADMIN')` on `PricingAdminController` preserved
- New platform roles are additive — existing tokens without the new roles continue to work
- `PlanPrice.createdBy`/`updatedBy` remain nullable for existing rows

---

## 5. Rollback Plan

1. Drop `platform_role_assignment`, `price_approval_request`, `price_audit_log` tables
2. Remove `PENDING_APPROVAL`, `APPROVED` from `PriceStatus` enum
3. Remove `PLATFORM_SUPER_ADMIN`, `BILLING_ADMIN` from `UserRole` enum (TypeScript only)
4. Revert `prisma.types.ts` and `jwt-auth.guard.ts` changes

---

## 6. Files to Create (Code)

| File | Purpose |
|------|---------|
| `apps/api/src/auth/platform-role.decorator.ts` | ✅ Created |
| `apps/api/src/auth/platform-role.guard.ts` | ✅ Created |
| `apps/api/src/auth/platform-role-assignment.service.ts` | ✅ Created |
| `apps/api/src/billing/price-audit-log.service.ts` | ✅ Created |
| `apps/api/src/auth/auth.module.ts` | ✅ Updated (exports new providers) |
| `apps/api/src/prisma/prisma.types.ts` | ✅ Updated (new UserRole values) |
| `apps/api/src/auth/jwt-auth.guard.ts` | ✅ Updated (accepts new roles) |

---

## 7. Files Needing DB Migration (Not Yet Created)

| File | Purpose | Status |
|------|---------|--------|
| `prisma/schema.prisma` or migration SQL | New enums + tables | Not created (no schema.prisma exists) |
| `apps/api/src/prisma/prisma.types.ts` | PlatformRoleAssignment type | Not created (in-memory service used) |
| `apps/api/src/billing/price-audit-log.service.ts` | Persistent audit log | In-memory only (needs DB table) |

---

## 8. Prisma Contract (contract.json) Notes

The `contract.json` at `database/prisma/contract.json` is a generated artifact. After applying migrations, regenerate it with:
```
prisma generate
```
Then verify the new models appear in `domain.namespaces.public.models`.
