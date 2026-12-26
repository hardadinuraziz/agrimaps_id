# API Documentation

AgriMap AI exposes a NestJS REST API (`apps/api`) running on `http://127.0.0.1:3000` by default. All monetary values use integer minor currency units (e.g. IDR sen). Authentication is via bearer JWT (`Authorization: Bearer <token>`).

## Base URL

Local development: `http://127.0.0.1:3000`

## Authentication

`POST /auth/register` — create a `FARMER` account  
`POST /auth/login` — returns a JWT access token (expires after 15 minutes)  
`GET /auth/me` — current authenticated user

## Users

`GET /users` — list users  
`POST /users` — create a user  
`GET /users/:id` — get a user

## Organizations

`POST /organizations` — create an organization  
`GET /organizations` — list organizations  
`GET /organizations/:id` — get an organization  
`PATCH /organizations/:id` — update an organization  
`DELETE /organizations/:id` — delete an organization (owners only)

## Memberships

`POST /organizations/:id/memberships` — add a member  
`GET /organizations/:id/memberships` — list members  
`PATCH /organizations/:id/memberships/:userId` — update a member role  
`DELETE /organizations/:id/memberships/:userId` — remove a member

## Farms

`GET /farms` — list farms  
`POST /farms` — create a farm  
`GET /farms/:farmId` — get a farm  
`PATCH /farms/:farmId` — update a farm  
`DELETE /farms/:farmId` — delete a farm  
`GET /farms/:farmId/fields` — list fields on a farm

## Fields

`GET /fields` — list fields  
`POST /fields` — create a field  
`GET /fields/:fieldId` — get a field  
`PATCH /fields/:fieldId` — update a field  
`DELETE /fields/:fieldId` — delete a field

## GIS

`POST /measurements/field` — measure polygon area/perimeter/centroid

## Billing

`GET /billing/plans` — list available plans  
`POST /billing/quote` — calculate a corporate quote (requires `areaHectares` for `ENTERPRISE`)  
`GET /billing/subscription` — get the authenticated user's subscription  
`POST /billing/subscriptions` — create/update a subscription

## Pricing

`GET /pricing/catalog` — public catalog: published plans, features, add-ons  
`POST /pricing/admin/plans` — create a plan  
`POST /pricing/admin/prices` — create/publish a price  
`POST /pricing/admin/addons` — create an add-on

## Payments

`POST /payments/checkout` — create a checkout session  
`POST /payments/portal` — create a customer portal session  
`POST /payments/webhook` — provider webhook (Stripe)  
`GET /payments/status/:sessionId` — payment status  
`POST /payments/refund` — refund a payment  
`POST /payments/cancel` — cancel a subscription

## Invoices

`POST /invoices` — create an invoice  
`GET /invoices` — list invoices  
`GET /invoices/:id` — get an invoice  
`POST /invoices/:id/status` — transition invoice status

## Subscriptions

`POST /subscriptions/activation/activate` — activate after verified payment  
`POST /subscriptions/activation/renew` — renew a subscription  
`POST /subscriptions/activation/:id/cancel` — cancel a subscription  
`POST /subscriptions/activation/:id/refund` — refund a subscription

## Finance — Customer (organization-scoped)

`GET /finance/customer/entity` — resolve the caller's organization finance entity  
`GET /finance/customer/income-statement` — income statement for a date range  
`GET /finance/customer/receivables` — accounts receivable  
`GET /finance/customer/payables` — accounts payable  
`GET /finance/customer/cashflow` — cashflow statement  
`GET /finance/customer/trial-balance` — trial balance as of a date

## Finance — Revenue Reconciliation

`POST /finance/reconciliation/reconcile` — reconcile bank transactions  
`GET /finance/reconciliation` — list reconciliations  
`GET /finance/reconciliation/summary` — reconciliation summary  
`POST /finance/reconciliation/:id/resolve` — mark a reconciliation resolved

## Finance — Agricultural

`GET /finance/agriculture/farm/:farmId/profitability` — farm profitability  
`GET /finance/agriculture/field/:fieldId/profitability` — field profitability  
`GET /finance/agriculture/crop-cycle/:cropCycleId/profitability` — crop cycle profitability  
`POST /finance/agriculture/budget-variance` — budget vs actual variance

## OpenAPI / Swagger

Interactive docs: `http://127.0.0.1:3000/docs`

## Running

```powershell
corepack pnpm install
corepack pnpm api:dev        # watch mode
corepack pnpm api:build      # production build
corepack pnpm api:test       # vitest suite
corepack pnpm exec oxlint --type-aware src/ test/
```

## Environment variables

See `.env.example` for the full list. Required at minimum: `DATABASE_URL`, `JWT_SECRET`.
