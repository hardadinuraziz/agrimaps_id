BEGIN;
CREATE TYPE "public"."AIPredictionStatus" AS ENUM ('PENDING', 'COMPLETED', 'ERROR');
CREATE TYPE "public"."AIPredictionType" AS ENUM ('YIELD_FORECAST', 'DISEASE_RISK', 'WATER_REQUIREMENT', 'PRICE_FORECAST', 'NDVI_ANOMALY', 'HARVEST_ESTIMATE', 'IRRIGATION_RECOMMENDATION', 'FERTILIZER_RECOMMENDATION');
CREATE TYPE "public"."AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');
CREATE TYPE "public"."ActivityCategory" AS ENUM ('LAND_PREPARATION', 'PLANTING', 'FERTILIZATION', 'IRRIGATION', 'PEST_CONTROL', 'DISEASE_INSPECTION', 'WEEDING', 'PRUNING', 'EQUIPMENT_USAGE', 'HARVEST', 'OTHER');
CREATE TYPE "public"."AddOnBillingType" AS ENUM ('RECURRING', 'ONE_TIME');
CREATE TYPE "public"."AnalyticsDataQualityStatus" AS ENUM ('PASS', 'WARN', 'FAIL');
CREATE TYPE "public"."AnalyticsDimensionType" AS ENUM ('DATE', 'ORGANIZATION', 'CUSTOMER', 'SUBSCRIPTION_PLAN', 'CURRENCY', 'GEOGRAPHY', 'PRODUCT');
CREATE TYPE "public"."AnalyticsFactType" AS ENUM ('REVENUE', 'SUBSCRIPTION_EVENT', 'CUSTOMER_ACTIVITY', 'SUPPORT_EVENT', 'INVENTORY_MOVEMENT', 'OPERATIONAL_USAGE', 'AGRICULTURAL_ACTIVITY');
CREATE TYPE "public"."AnalyticsMetricAggregation" AS ENUM ('SUM', 'COUNT', 'AVG', 'MIN', 'MAX', 'COUNT_DISTINCT');
CREATE TYPE "public"."AnalyticsMetricUnit" AS ENUM ('CURRENCY', 'COUNT', 'PERCENT', 'RATIO', 'DAYS', 'HOURS');
CREATE TYPE "public"."AnalyticsPredictionConfidence" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "public"."AnalyticsRefreshStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL');
CREATE TYPE "public"."AnalyticsSnapshotGranularity" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY');
CREATE TYPE "public"."ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "public"."BankConnectionStatus" AS ENUM ('PENDING', 'ACTIVE', 'EXPIRED', 'REVOKED', 'ERROR', 'MANUAL_IMPORT');
CREATE TYPE "public"."BankSyncStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL');
CREATE TYPE "public"."BankTransactionType" AS ENUM ('DEBIT', 'CREDIT', 'TRANSFER', 'FEE', 'INTEREST', 'ADJUSTMENT');
CREATE TYPE "public"."BillingInterval" AS ENUM ('MONTHLY', 'YEARLY');
CREATE TYPE "public"."BillingPlan" AS ENUM ('FREE', 'PRO', 'ENTERPRISE');
CREATE TYPE "public"."ChangeType" AS ENUM ('VEGETATION', 'WATER_BODY', 'SOIL', 'INFRASTRUCTURE', 'BOUNDARY');
CREATE TYPE "public"."CropCycleStatus" AS ENUM ('PLANNED', 'PLANTING', 'GROWING', 'HARVESTING', 'COMPLETED', 'CANCELLED');
CREATE TYPE "public"."CropLifecycleStage" AS ENUM ('LAND_PREPARATION', 'PLANTING', 'GERMINATION', 'VEGETATIVE_GROWTH', 'FLOWERING', 'FRUIT_DEVELOPMENT', 'HARVEST', 'POST_HARVEST', 'FIELD_RECOVERY');
CREATE TYPE "public"."CropVarietyStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');
CREATE TYPE "public"."CryptoTransactionType" AS ENUM ('BUY', 'SELL', 'RECEIVE', 'SEND', 'INTERNAL_TRANSFER', 'EXCHANGE_CONVERSION', 'NETWORK_FEE', 'TOKEN_SWAP');
CREATE TYPE "public"."CustomerClassification" AS ENUM ('SMALLHOLDER', 'COMMERCIAL', 'ENTERPRISE', 'COOPERATIVE');
CREATE TYPE "public"."CustomerEngagementEventType" AS ENUM ('LOGIN', 'FEATURE_USE', 'API_CALL', 'SUPPORT_INTERACTION', 'PAYMENT', 'ONBOARDING_STEP');
CREATE TYPE "public"."CustomerIntelligenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "public"."CustomerIntelligenceType" AS ENUM ('CHURN_RISK', 'RENEWAL_RISK', 'ENGAGEMENT_SCORE', 'GROWTH_OPPORTUNITY');
CREATE TYPE "public"."CustomerLifecycleStage" AS ENUM ('LEAD', 'PROSPECT', 'QUALIFIED', 'DEMO', 'NEGOTIATION', 'CUSTOMER', 'ONBOARDING', 'ACTIVE', 'RENEWAL', 'RETAINED', 'INACTIVE', 'SUSPENDED', 'CHURNED', 'ARCHIVED');
CREATE TYPE "public"."CustomerPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'VIP');
CREATE TYPE "public"."CustomerRiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "public"."CustomerSegmentOperator" AS ENUM ('EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN', 'GREATER_THAN', 'LESS_THAN', 'CONTAINS');
CREATE TYPE "public"."CustomerSegmentType" AS ENUM ('STATIC', 'DYNAMIC');
CREATE TYPE "public"."CustomerSource" AS ENUM ('WEBSITE', 'REFERRAL', 'MARKETING_CAMPAIGN', 'DIRECT_SALES', 'PARTNER', 'EVENT');
CREATE TYPE "public"."CustomerSuccessPlanStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED');
CREATE TYPE "public"."CustomerSuccessTaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
CREATE TYPE "public"."CustomerSuccessTaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'CANCELLED');
CREATE TYPE "public"."DigitalTwinElementType" AS ENUM ('TERRAIN_ELEVATION', 'SOIL_ZONE', 'IRRIGATION_ZONE', 'DRAINAGE_ZONE', 'INFRASTRUCTURE');
CREATE TYPE "public"."EntitlementAction" AS ENUM ('ALLOW', 'DENY');
CREATE TYPE "public"."FarmStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');
CREATE TYPE "public"."FeatureBillingType" AS ENUM ('INCLUDED_IN_PLAN', 'PAID_ADDON', 'USAGE_BASED', 'ONE_TIME_SERVICE', 'ENTERPRISE_CUSTOM');
CREATE TYPE "public"."FeatureCategory" AS ENUM ('GIS', 'AGRICULTURE', 'AI', 'FINANCE', 'ENTERPRISE');
CREATE TYPE "public"."FeatureStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'DEPRECATED');
CREATE TYPE "public"."FieldStatus" AS ENUM ('ACTIVE', 'FALLOW', 'HARVESTED', 'PLANNED');
CREATE TYPE "public"."FinanceRole" AS ENUM ('FINANCE_STAFF', 'FINANCE_MANAGER', 'CFO', 'AUDITOR');
CREATE TYPE "public"."FinanceScope" AS ENUM ('PLATFORM', 'ORGANIZATION');
CREATE TYPE "public"."HarvestQualityGrade" AS ENUM ('GRADE_A', 'GRADE_B', 'GRADE_C', 'REJECTED');
CREATE TYPE "public"."ImportStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'PARTIAL');
CREATE TYPE "public"."IntegrationStatus" AS ENUM ('CONNECTED', 'DISCONNECTED', 'ERROR');
CREATE TYPE "public"."IntegrationType" AS ENUM ('WEATHER', 'SATELLITE', 'PAYMENT', 'LOGISTICS', 'ACCOUNTING', 'OTHER');
CREATE TYPE "public"."InventoryCategory" AS ENUM ('SEEDS', 'FERTILIZER', 'PESTICIDE', 'FUEL', 'EQUIPMENT', 'OTHER');
CREATE TYPE "public"."InventoryMovementType" AS ENUM ('IN', 'OUT', 'ADJUSTMENT');
CREATE TYPE "public"."InvoiceStatus" AS ENUM ('DRAFT', 'OPEN', 'PAID', 'VOID', 'UNCOLLECTIBLE');
CREATE TYPE "public"."JournalEntryStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'POSTED', 'REVERSED', 'VOIDED');
CREATE TYPE "public"."MarketplaceCategory" AS ENUM ('SEED', 'FERTILIZER', 'PESTICIDE', 'EQUIPMENT', 'PRODUCE', 'SERVICE', 'LAND_LEASE');
CREATE TYPE "public"."MarketplaceListingStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'SOLD', 'ARCHIVED');
CREATE TYPE "public"."MdmApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "public"."MdmDataQualityStatus" AS ENUM ('PENDING', 'VALID', 'INVALID', 'WARNING', 'DUPLICATE');
CREATE TYPE "public"."MdmEntityType" AS ENUM ('CUSTOMER', 'UNIT_OF_MEASURE', 'CURRENCY', 'EQUIPMENT', 'MATERIAL', 'ORGANIZATION', 'FARM', 'FIELD', 'SUPPLIER');
CREATE TYPE "public"."MembershipRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER');
CREATE TYPE "public"."MeteringType" AS ENUM ('NONE', 'METERED', 'QUOTA');
CREATE TYPE "public"."ObservationType" AS ENUM ('SATELLITE', 'MANUAL');
CREATE TYPE "public"."OverlapSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "public"."PaymentProvider" AS ENUM ('STRIPE', 'MIDTRANS', 'XENDIT', 'CRYPTO');
CREATE TYPE "public"."PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED');
CREATE TYPE "public"."PermissionCategory" AS ENUM ('PLATFORM', 'PRICING', 'BILLING', 'CUSTOMERS', 'ANALYTICS', 'SECURITY', 'SETTINGS');
CREATE TYPE "public"."PlanChangeStatus" AS ENUM ('PENDING', 'APPLIED', 'CANCELLED');
CREATE TYPE "public"."PlanChangeTiming" AS ENUM ('IMMEDIATE', 'NEXT_PERIOD');
CREATE TYPE "public"."PlatformRole" AS ENUM ('PLATFORM_SUPER_ADMIN', 'ADMIN', 'BILLING_ADMIN', 'ANALYST');
CREATE TYPE "public"."PriceStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "public"."PriceType" AS ENUM ('STANDARD', 'CUSTOM', 'ENTERPRISE_CONTRACT');
CREATE TYPE "public"."ProrationMode" AS ENUM ('PRORATE', 'FULL', 'NONE');
CREATE TYPE "public"."PurchaseOrderStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED');
CREATE TYPE "public"."ReconciliationStatus" AS ENUM ('UNMATCHED', 'SUGGESTED', 'MATCHED', 'PARTIALLY_MATCHED', 'EXCEPTION', 'REVIEW_REQUIRED');
CREATE TYPE "public"."SLAEventType" AS ENUM ('RESPONSE_DUE', 'RESOLUTION_DUE', 'BREACH_WARNING', 'BREACH', 'ESCALATED', 'RESOLVED_WITHIN_SLA', 'RESOLVED_BEYOND_SLA');
CREATE TYPE "public"."SLAPolicyStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');
CREATE TYPE "public"."SatelliteImagerySource" AS ENUM ('SENTINEL_2', 'LANDSAT_8', 'MODIS', 'PLANETSCOPE');
CREATE TYPE "public"."SatelliteImageryStatus" AS ENUM ('PENDING', 'READY', 'ERROR');
CREATE TYPE "public"."SimulationStatus" AS ENUM ('DRAFT', 'RUNNING', 'COMPLETED', 'FAILED', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "public"."SimulationType" AS ENUM ('LAND_ALLOCATION', 'FERTILIZER_REQUIREMENT', 'WATER_REQUIREMENT', 'OPERATIONAL_COST', 'EXPECTED_HARVEST');
CREATE TYPE "public"."SoilAnalysisStatus" AS ENUM ('PENDING', 'COMPLETED', 'ERROR');
CREATE TYPE "public"."SoilType" AS ENUM ('SANDY', 'LOAMY', 'CLAY', 'PEATY', 'CHALKY', 'SILTY');
CREATE TYPE "public"."SubscriptionAddOnStatus" AS ENUM ('ACTIVE', 'CANCELLED');
CREATE TYPE "public"."SubscriptionStatus" AS ENUM ('ACTIVE', 'TRIAL', 'PAST_DUE', 'CANCELLED', 'EXPIRED', 'SUSPENDED');
CREATE TYPE "public"."SupplierStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'BLACKLISTED');
CREATE TYPE "public"."SupportAIAnalysisStatus" AS ENUM ('PENDING', 'COMPLETED', 'ERROR', 'FALLBACK');
CREATE TYPE "public"."SupportTicketCategory" AS ENUM ('TECHNICAL', 'BILLING', 'ACCESS', 'FEATURE_REQUEST', 'BUG_REPORT', 'GENERAL');
CREATE TYPE "public"."SupportTicketPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');
CREATE TYPE "public"."SupportTicketStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED');
CREATE TYPE "public"."TraceabilityStatus" AS ENUM ('PLANTED', 'GROWING', 'HARVESTED', 'PROCESSED', 'SHIPPED', 'DELIVERED');
CREATE TYPE "public"."UserRole" AS ENUM ('FARMER', 'ADMIN', 'ANALYST');
CREATE TYPE "public"."WorkOrderPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
CREATE TYPE "public"."WorkOrderStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TABLE "public"."AIPrediction" (
  "actualOutcome" jsonb DEFAULT '{}'::jsonb,
  "confidence" numeric(5,4),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropCycleId" text,
  "evaluatedAt" timestamp(3),
  "evaluationScore" numeric(5,4),
  "fieldId" text,
  "id" text NOT NULL,
  "inputData" jsonb DEFAULT '{}'::jsonb,
  "modelVersionId" text,
  "notes" text,
  "organizationId" text NOT NULL,
  "predictedAt" timestamp(3),
  "result" jsonb DEFAULT '{}'::jsonb,
  "status" "AIPredictionStatus" DEFAULT 'PENDING'::"AIPredictionStatus" NOT NULL,
  "type" "AIPredictionType" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AccountingPeriod" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "endDate" timestamp(3) NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "periodName" text NOT NULL,
  "startDate" timestamp(3) NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AccountsPayable" (
  "amount" numeric(36,18) NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "dueDate" timestamp(3),
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "invoiceNumber" text,
  "outstandingAmount" numeric(36,18) NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "vendorId" text,
  "vendorName" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AccountsReceivable" (
  "amount" numeric(36,18) NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "customerId" text,
  "customerName" text NOT NULL,
  "dueDate" timestamp(3),
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "invoiceId" text,
  "outstandingAmount" numeric(36,18) NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AddOn" (
  "amount" int4 NOT NULL,
  "billingType" "AddOnBillingType" DEFAULT 'RECURRING'::"AddOnBillingType" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "interval" "BillingInterval",
  "isActive" bool DEFAULT true NOT NULL,
  "key" text NOT NULL,
  "maxQuantity" int4,
  "name" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "updatedBy" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AdministratorAuditLog" (
  "action" text NOT NULL,
  "actorId" text NOT NULL,
  "entityId" text NOT NULL,
  "entityType" text NOT NULL,
  "id" text NOT NULL,
  "ipAddress" text,
  "newValues" jsonb DEFAULT '{}'::jsonb,
  "oldValues" jsonb DEFAULT '{}'::jsonb,
  "timestamp" timestamp(3) DEFAULT (now()) NOT NULL,
  "userAgent" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AdministratorInvitation" (
  "acceptedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "email" text NOT NULL,
  "expiresAt" timestamp(3) NOT NULL,
  "id" text NOT NULL,
  "invitedBy" text NOT NULL,
  "organizationId" text,
  "role" "PlatformRole" NOT NULL,
  "token" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AdministratorMfa" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "isEnabled" bool DEFAULT false NOT NULL,
  "lastVerifiedAt" timestamp(3),
  "recoveryCodes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "secret" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AdministratorSession" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "expiresAt" timestamp(3) NOT NULL,
  "id" text NOT NULL,
  "ipAddress" text,
  "revokedAt" timestamp(3),
  "token" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userAgent" text,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDataQualityCheck" (
  "checkName" text NOT NULL,
  "checkType" text NOT NULL,
  "checkedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "details" jsonb DEFAULT '{}'::jsonb,
  "entityType" text NOT NULL,
  "id" text NOT NULL,
  "issueCount" int4 DEFAULT 0 NOT NULL,
  "organizationId" text NOT NULL,
  "recordCount" int4 DEFAULT 0 NOT NULL,
  "status" "AnalyticsDataQualityStatus" DEFAULT 'PASS'::"AnalyticsDataQualityStatus" NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionCurrency" (
  "code" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "isBase" bool DEFAULT false NOT NULL,
  "minorUnits" int4 DEFAULT 2 NOT NULL,
  "name" text,
  "symbol" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionCustomer" (
  "churnRiskScore" int4,
  "classification" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "customerId" text,
  "customerLifecycleId" text NOT NULL,
  "engagementScore" int4,
  "healthScore" int4,
  "id" text NOT NULL,
  "lastActivityAt" timestamp(3),
  "name" text,
  "organizationId" text NOT NULL,
  "stage" text,
  "totalRevenueMinor" int4 DEFAULT 0 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionDate" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "date" timestamp(3) NOT NULL,
  "day" int4 NOT NULL,
  "dayOfWeek" int4 NOT NULL,
  "dayOfYear" int4 NOT NULL,
  "id" text NOT NULL,
  "isHoliday" bool DEFAULT false NOT NULL,
  "isWeekend" bool DEFAULT false NOT NULL,
  "month" int4 NOT NULL,
  "periodEnd" timestamp(3) NOT NULL,
  "periodStart" timestamp(3) NOT NULL,
  "quarter" int4 NOT NULL,
  "week" int4 NOT NULL,
  "year" int4 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionGeography" (
  "city" text,
  "country" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "customerCount" int4 DEFAULT 0 NOT NULL,
  "id" text NOT NULL,
  "latitude" numeric(10,7),
  "longitude" numeric(10,7),
  "organizationId" text NOT NULL,
  "postalCode" text,
  "state" text,
  "totalRevenueMinor" int4 DEFAULT 0 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionOrganization" (
  "activeSubscription" bool DEFAULT false NOT NULL,
  "businessType" text,
  "city" text,
  "country" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "customerCount" int4 DEFAULT 0 NOT NULL,
  "id" text NOT NULL,
  "industry" text,
  "lastSyncedAt" timestamp(3),
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "slug" text,
  "state" text,
  "totalRevenueMinor" int4 DEFAULT 0 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsDimensionSubscriptionPlan" (
  "activeSubscriptionCount" int4 DEFAULT 0 NOT NULL,
  "amountMinor" int4 DEFAULT 0 NOT NULL,
  "billingUnit" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "id" text NOT NULL,
  "interval" text,
  "key" text,
  "name" text,
  "planId" text NOT NULL,
  "totalMrrMinor" int4 DEFAULT 0 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactAgriculturalActivity" (
  "activityCategory" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropCycleId" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "dateId" text NOT NULL,
  "farmActivityId" text,
  "harvestId" text,
  "harvestQuantity" numeric(12,4),
  "id" text NOT NULL,
  "laborCost" numeric(12,2),
  "laborHours" numeric(6,2),
  "occurredAt" timestamp(3) NOT NULL,
  "organizationId" text NOT NULL,
  "sourceRecordId" text NOT NULL,
  "sourceRecordType" text NOT NULL,
  "unit" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactCustomerActivity" (
  "activityDate" timestamp(3) NOT NULL,
  "activityType" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "dateId" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "sourceRecordId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactInventoryMovement" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "dateId" text NOT NULL,
  "id" text NOT NULL,
  "inventoryItemId" text NOT NULL,
  "movementType" text NOT NULL,
  "occurredAt" timestamp(3) NOT NULL,
  "organizationId" text NOT NULL,
  "purchaseOrderId" text,
  "quantity" numeric(12,4) NOT NULL,
  "sourceRecordId" text NOT NULL,
  "totalCost" numeric(12,4),
  "unitCost" numeric(12,4),
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactRevenue" (
  "amountMinor" int4 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text NOT NULL,
  "customerLifecycleId" text,
  "dateId" text NOT NULL,
  "factType" text NOT NULL,
  "id" text NOT NULL,
  "invoiceId" text,
  "occurredAt" timestamp(3) NOT NULL,
  "organizationId" text NOT NULL,
  "paymentId" text,
  "sourceRecordId" text NOT NULL,
  "sourceRecordType" text NOT NULL,
  "subscriptionId" text,
  "taxAmountMinor" int4 DEFAULT 0 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactSubscription" (
  "amountMinor" int4 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text NOT NULL,
  "customerLifecycleId" text,
  "dateId" text NOT NULL,
  "eventType" text NOT NULL,
  "id" text NOT NULL,
  "occurredAt" timestamp(3) NOT NULL,
  "organizationId" text NOT NULL,
  "planId" text,
  "seats" int4 DEFAULT 1 NOT NULL,
  "sourceRecordId" text NOT NULL,
  "status" text NOT NULL,
  "subscriptionId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsFactSupportEvent" (
  "category" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "dateId" text NOT NULL,
  "eventType" text NOT NULL,
  "id" text NOT NULL,
  "isBreach" bool DEFAULT false NOT NULL,
  "minutesElapsed" int4,
  "occurredAt" timestamp(3) NOT NULL,
  "organizationId" text NOT NULL,
  "priority" text,
  "sourceRecordId" text NOT NULL,
  "ticketId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsMetricDefinition" (
  "aggregation" "AnalyticsMetricAggregation" NOT NULL,
  "category" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR',
  "description" text,
  "filters" jsonb DEFAULT '{}'::jsonb,
  "formula" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "key" text NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "sourceEntity" text NOT NULL,
  "sourceField" text,
  "unit" "AnalyticsMetricUnit" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsRefreshJob" (
  "completedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "errorCount" int4 DEFAULT 0 NOT NULL,
  "errorDetails" jsonb DEFAULT '{}'::jsonb,
  "errorMessage" text,
  "id" text NOT NULL,
  "jobType" text NOT NULL,
  "organizationId" text NOT NULL,
  "recordsInserted" int4 DEFAULT 0 NOT NULL,
  "recordsProcessed" int4 DEFAULT 0 NOT NULL,
  "recordsUpdated" int4 DEFAULT 0 NOT NULL,
  "sourceModule" text,
  "startedAt" timestamp(3),
  "status" "AnalyticsRefreshStatus" DEFAULT 'PENDING'::"AnalyticsRefreshStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."AnalyticsSnapshot" (
  "calculatedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "calculatedBy" text,
  "category" text NOT NULL,
  "changePercent" numeric(12,4),
  "currency" text DEFAULT 'IDR' NOT NULL,
  "dataFreshnessMinutes" int4,
  "dataQualityStatus" "AnalyticsDataQualityStatus" DEFAULT 'PASS'::"AnalyticsDataQualityStatus" NOT NULL,
  "granularity" "AnalyticsSnapshotGranularity" NOT NULL,
  "id" text NOT NULL,
  "metricKey" text NOT NULL,
  "metricName" text,
  "organizationId" text NOT NULL,
  "periodEnd" timestamp(3) NOT NULL,
  "periodStart" timestamp(3) NOT NULL,
  "previousValue" numeric(36,18),
  "sourceJobId" text,
  "value" numeric(36,18) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ApprovalRequest" (
  "amount" numeric(36,18),
  "approvalWorkflowId" text NOT NULL,
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "referenceId" text NOT NULL,
  "referenceType" text NOT NULL,
  "rejectionReason" text,
  "requestType" text NOT NULL,
  "requestedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "requestedBy" text,
  "status" "ApprovalStatus" DEFAULT 'PENDING'::"ApprovalStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ApprovalWorkflow" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "minAmountThreshold" numeric(36,18),
  "name" text NOT NULL,
  "requiredApprovers" int4 DEFAULT 1 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankAccount" (
  "accountName" text,
  "accountNumber" text,
  "accountType" text,
  "balance" numeric(36,18) DEFAULT '0.000000000000000000'::numeric(36,18) NOT NULL,
  "balanceAsOf" timestamp(3),
  "bankConnectionId" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "externalAccountId" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "provider" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankConnection" (
  "connectionStatus" "BankConnectionStatus" DEFAULT 'PENDING'::"BankConnectionStatus" NOT NULL,
  "consentExpiresAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "encryptedRefreshToken" text,
  "encryptedToken" text,
  "externalConnectionId" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isReadOnly" bool DEFAULT true NOT NULL,
  "lastSyncAt" timestamp(3),
  "lastSyncError" text,
  "lastSyncStatus" "BankSyncStatus",
  "provider" text NOT NULL,
  "scope" text,
  "syncRetryCount" int4 DEFAULT 0 NOT NULL,
  "tokenExpiresAt" timestamp(3),
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankReconciliation" (
  "bankAccountId" text NOT NULL,
  "bookBalance" numeric(36,18) NOT NULL,
  "completedAt" timestamp(3),
  "createdBy" text,
  "difference" numeric(36,18) NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "startedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "statementEndingBalance" numeric(36,18) NOT NULL,
  "statementPeriodEnd" timestamp(3) NOT NULL,
  "statementPeriodStart" timestamp(3) NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankStatementImport" (
  "bankAccountId" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "errorDetails" jsonb DEFAULT '{}'::jsonb,
  "errorRows" int4 DEFAULT 0 NOT NULL,
  "fileName" text NOT NULL,
  "fileType" text NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "importBatchId" text,
  "importStatus" "ImportStatus" DEFAULT 'PENDING'::"ImportStatus" NOT NULL,
  "importedRows" int4 DEFAULT 0 NOT NULL,
  "totalRows" int4 DEFAULT 0 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankSyncJob" (
  "bankConnectionId" text NOT NULL,
  "completedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "errorMessage" text,
  "id" text NOT NULL,
  "startedAt" timestamp(3),
  "status" "BankSyncStatus" DEFAULT 'PENDING'::"BankSyncStatus" NOT NULL,
  "transactionsSynced" int4 DEFAULT 0 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BankTransaction" (
  "amount" numeric(36,18) NOT NULL,
  "balanceAfter" numeric(36,18),
  "bankAccountId" text NOT NULL,
  "counterpartyAccount" text,
  "counterpartyName" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text NOT NULL,
  "description" text,
  "externalTransactionId" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isReconciled" bool DEFAULT false NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb,
  "postedDate" timestamp(3),
  "reconciliationId" text,
  "reference" text,
  "transactionDate" timestamp(3) NOT NULL,
  "transactionType" "BankTransactionType" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BillingAccount" (
  "country" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "email" text NOT NULL,
  "id" text NOT NULL,
  "name" text,
  "organizationId" text,
  "ownerId" text,
  "unitType" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."BillingAddress" (
  "billingAccountId" text NOT NULL,
  "city" text,
  "country" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "line1" text,
  "line2" text,
  "name" text,
  "organizationId" text,
  "postalCode" text,
  "state" text,
  "taxId" text,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Budget" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "periodEnd" timestamp(3) NOT NULL,
  "periodStart" timestamp(3) NOT NULL,
  "spentAmount" numeric(36,18) DEFAULT '0.000000000000000000'::numeric(36,18) NOT NULL,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "totalAmount" numeric(36,18) NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ChartOfAccount" (
  "accountType" "AccountType" NOT NULL,
  "code" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "description" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "parentId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CropCategory" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CropCycle" (
  "actualHarvest" timestamp(3),
  "areaHectares" numeric(10,2),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropVarietyId" text,
  "expectedHarvest" timestamp(3),
  "expectedYield" numeric(12,2),
  "farmId" text NOT NULL,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "lifecycleStage" text,
  "name" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "plantingDate" timestamp(3),
  "responsibleUserId" text,
  "status" "CropCycleStatus" DEFAULT 'PLANNED'::"CropCycleStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "yieldKg" numeric(12,2),
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CropVariety" (
  "categoryId" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "family" text,
  "id" text NOT NULL,
  "maturityDays" int4,
  "name" text NOT NULL,
  "optimalPhMax" numeric(4,2),
  "optimalPhMin" numeric(4,2),
  "scientificName" text,
  "season" text,
  "status" "CropVarietyStatus" DEFAULT 'ACTIVE'::"CropVarietyStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "waterRequirementMm" int4,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoAsset" (
  "chainId" int4,
  "contractAddress" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "decimals" int4 DEFAULT 18 NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "network" text NOT NULL,
  "symbol" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoConversion" (
  "completedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "exchangeRate" numeric(36,18) NOT NULL,
  "feeAmount" numeric(36,18) DEFAULT '0.000000000000000000'::numeric(36,18) NOT NULL,
  "feeAsset" text,
  "fromAmount" numeric(36,18) NOT NULL,
  "fromAsset" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text,
  "status" text NOT NULL,
  "toAmount" numeric(36,18) NOT NULL,
  "toAsset" text NOT NULL,
  "txHash" text,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoExchangeConnection" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "encryptedApiKey" text,
  "encryptedApiSecret" text,
  "encryptedPassphrase" text,
  "exchangeName" text NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isReadOnly" bool DEFAULT true NOT NULL,
  "lastSyncAt" timestamp(3),
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoPayment" (
  "amountCrypto" numeric(36,18) NOT NULL,
  "amountFiat" int4 NOT NULL,
  "asset" text NOT NULL,
  "confirmations" int4 DEFAULT 0 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "exchangeRate" numeric(36,18) NOT NULL,
  "fiatCurrency" text NOT NULL,
  "id" text NOT NULL,
  "metadata" jsonb,
  "network" text NOT NULL,
  "organizationId" text,
  "paidAt" timestamp(3),
  "requiredConfirmations" int4 DEFAULT 1 NOT NULL,
  "status" text NOT NULL,
  "txHash" text,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  "walletAddress" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoTransaction" (
  "acquisitionCost" numeric(36,18),
  "asset" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cryptoWalletReferenceId" text,
  "fee" numeric(36,18),
  "financeEntityId" text NOT NULL,
  "functionalCurrency" text DEFAULT 'IDR' NOT NULL,
  "gasFee" numeric(36,18),
  "id" text NOT NULL,
  "importBatchId" text,
  "isInternalTransfer" bool DEFAULT false NOT NULL,
  "network" text NOT NULL,
  "quantity" numeric(36,18) NOT NULL,
  "realizedGainLoss" numeric(36,18),
  "transactionCurrency" text,
  "transactionType" "CryptoTransactionType" NOT NULL,
  "txHash" text,
  "unrealizedGainLoss" numeric(36,18),
  "updatedAt" timestamp(3) NOT NULL,
  "valuationSource" text,
  "valuationTimestamp" timestamp(3),
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoValuation" (
  "assetSymbol" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cryptoAssetId" text NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "quantity" numeric(36,18) NOT NULL,
  "source" text NOT NULL,
  "timestamp" timestamp(3) DEFAULT (now()) NOT NULL,
  "totalValue" numeric(36,18) NOT NULL,
  "valuationCurrency" text DEFAULT 'IDR' NOT NULL,
  "valuationPrice" numeric(36,18) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoWallet" (
  "address" text NOT NULL,
  "asset" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "network" text NOT NULL,
  "organizationId" text,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CryptoWalletReference" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cryptoAssetId" text NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "label" text,
  "updatedAt" timestamp(3) NOT NULL,
  "walletAddress" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Currency" (
  "code" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "isBase" bool DEFAULT false NOT NULL,
  "minorUnits" int4 DEFAULT 2 NOT NULL,
  "name" text NOT NULL,
  "numericCode" text,
  "symbol" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CurrencyRate" (
  "baseAsset" text NOT NULL,
  "expiresAt" timestamp(3) NOT NULL,
  "fetchedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "quoteAsset" text NOT NULL,
  "rate" numeric(36,18) NOT NULL,
  "source" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Customer" (
  "address" text,
  "category" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "customerCode" text,
  "email" text,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "phone" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "taxId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerActivity" (
  "activityDate" timestamp(3) NOT NULL,
  "activityType" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "subject" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerDocument" (
  "category" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text,
  "downloadedAt" timestamp(3),
  "downloadedBy" text,
  "fileName" text NOT NULL,
  "fileSize" int4,
  "fileType" text,
  "fileUrl" text NOT NULL,
  "id" text NOT NULL,
  "isPrivate" bool DEFAULT true NOT NULL,
  "organizationId" text NOT NULL,
  "supportTicketId" text,
  "updatedAt" timestamp(3) NOT NULL,
  "uploadedBy" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerEngagementEvent" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "eventData" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "eventType" "CustomerEngagementEventType" NOT NULL,
  "id" text NOT NULL,
  "occurredAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "organizationId" text NOT NULL,
  "source" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerFollowUp" (
  "completedAt" timestamp(3),
  "completedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "dueDate" timestamp(3) NOT NULL,
  "followUpType" text NOT NULL,
  "id" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "subject" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerHealthScore" (
  "calculatedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "factors" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "id" text NOT NULL,
  "lastCalculatedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "level" text NOT NULL,
  "organizationId" text NOT NULL,
  "score" int4 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerIntelligenceSnapshot" (
  "calculatedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "calculatedBy" text,
  "confidence" int4,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "factors" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "id" text NOT NULL,
  "intelligenceType" "CustomerIntelligenceType" NOT NULL,
  "level" "CustomerIntelligenceLevel" NOT NULL,
  "modelVersion" text,
  "organizationId" text NOT NULL,
  "score" int4 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerLifecycle" (
  "accountManagerId" text,
  "classification" "CustomerClassification",
  "convertedAt" timestamp(3),
  "convertedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "customerId" text,
  "estimatedValueMinor" int4,
  "expectedCloseDate" timestamp(3),
  "id" text NOT NULL,
  "industry" text,
  "notes" text,
  "organizationId" text NOT NULL,
  "source" "CustomerSource",
  "sourceDetail" text,
  "stage" "CustomerLifecycleStage" DEFAULT 'LEAD'::"CustomerLifecycleStage" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerNote" (
  "content" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "id" text NOT NULL,
  "isPrivate" bool DEFAULT false NOT NULL,
  "organizationId" text NOT NULL,
  "title" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerNotification" (
  "actionUrl" text,
  "content" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "expiresAt" timestamp(3),
  "id" text NOT NULL,
  "isRead" bool DEFAULT false NOT NULL,
  "organizationId" text NOT NULL,
  "readAt" timestamp(3),
  "title" text NOT NULL,
  "type" text NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerOnboarding" (
  "completedAt" timestamp(3),
  "completedSteps" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currentStep" int4 DEFAULT 1 NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "skippedSteps" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "startedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "status" text DEFAULT 'IN_PROGRESS' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerRiskAssessment" (
  "assessedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "factors" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "recommendedActions" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "reviewedAt" timestamp(3),
  "reviewedBy" text,
  "riskLevel" "CustomerRiskLevel" NOT NULL,
  "riskScore" int4 NOT NULL,
  "riskType" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerSegment" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "description" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "rules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "segmentType" "CustomerSegmentType" DEFAULT 'DYNAMIC'::"CustomerSegmentType" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerSegmentMembership" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "customerLifecycleId" text NOT NULL,
  "id" text NOT NULL,
  "matchedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "organizationId" text NOT NULL,
  "segmentId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerSuccessMilestone" (
  "completedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "dueDate" timestamp(3),
  "id" text NOT NULL,
  "planId" text NOT NULL,
  "sortOrder" int4 DEFAULT 0 NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "title" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerSuccessPlan" (
  "completedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "customerLifecycleId" text NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "startDate" timestamp(3) NOT NULL,
  "status" "CustomerSuccessPlanStatus" DEFAULT 'DRAFT'::"CustomerSuccessPlanStatus" NOT NULL,
  "targetDate" timestamp(3),
  "title" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."CustomerSuccessTask" (
  "assigneeId" text,
  "completedAt" timestamp(3),
  "completedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "customerLifecycleId" text,
  "description" text,
  "dueDate" timestamp(3),
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "planId" text,
  "priority" "CustomerSuccessTaskPriority" DEFAULT 'MEDIUM'::"CustomerSuccessTaskPriority" NOT NULL,
  "status" "CustomerSuccessTaskStatus" DEFAULT 'PENDING'::"CustomerSuccessTaskStatus" NOT NULL,
  "taskType" text NOT NULL,
  "title" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."DataLineage" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "relationshipType" text NOT NULL,
  "sourceEntityId" text NOT NULL,
  "sourceEntityType" text NOT NULL,
  "targetEntityId" text NOT NULL,
  "targetEntityType" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."DataQualityIssue" (
  "description" text,
  "detectedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "entityId" text NOT NULL,
  "entityType" text NOT NULL,
  "fieldName" text,
  "id" text NOT NULL,
  "issueType" text NOT NULL,
  "organizationId" text NOT NULL,
  "resolvedAt" timestamp(3),
  "resolvedBy" text,
  "severity" text NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."DigitalTwinSimulation" (
  "accuracyNotes" text,
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "assumptions" jsonb DEFAULT '{}'::jsonb,
  "coordinateSystem" text DEFAULT 'EPSG:4326' NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "executedAt" timestamp(3),
  "executedBy" text,
  "farmId" text,
  "fieldId" text,
  "id" text NOT NULL,
  "inputParameters" jsonb DEFAULT '{}'::jsonb,
  "organizationId" text NOT NULL,
  "rejectionReason" text,
  "results" jsonb DEFAULT '{}'::jsonb,
  "simulationType" "SimulationType" NOT NULL,
  "status" "SimulationStatus" DEFAULT 'DRAFT'::"SimulationStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."DrainageZone" (
  "areaHectares" numeric(10,2),
  "boundaryGeoJson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "drainageType" text,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "slopePercent" numeric(5,2),
  "updatedAt" timestamp(3) NOT NULL,
  "zoneCode" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."DuplicateRecord" (
  "detectedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "duplicateOfId" text,
  "entityId" text NOT NULL,
  "entityType" text NOT NULL,
  "id" text NOT NULL,
  "matchConfidence" numeric(5,4),
  "organizationId" text NOT NULL,
  "resolvedAt" timestamp(3),
  "resolvedBy" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Entitlement" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "key" text NOT NULL,
  "name" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Equipment" (
  "category" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "equipmentCode" text,
  "id" text NOT NULL,
  "location" text,
  "manufacturer" text,
  "model" text,
  "name" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "purchaseDate" timestamp(3),
  "serialNumber" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ExchangeRate" (
  "baseCurrency" text NOT NULL,
  "expiresAt" timestamp(3) NOT NULL,
  "fetchedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "quoteCurrency" text NOT NULL,
  "rate" numeric(36,18) NOT NULL,
  "source" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Expense" (
  "amount" numeric(36,18) NOT NULL,
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "description" text,
  "expenseCategoryId" text,
  "expenseDate" timestamp(3) NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "receiptDocumentId" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "vendor" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ExpenseCategory" (
  "code" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "parentId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Farm" (
  "address" text,
  "areaHectares" numeric(10,2),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "financeEntityId" text,
  "id" text NOT NULL,
  "location" text,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "status" "FarmStatus" DEFAULT 'ACTIVE'::"FarmStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FarmActivity" (
  "activityDate" timestamp(3) NOT NULL,
  "attachments" jsonb DEFAULT '[]'::jsonb,
  "category" "ActivityCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropCycleId" text,
  "description" text,
  "evidenceUrl" text,
  "farmId" text NOT NULL,
  "fieldId" text,
  "id" text NOT NULL,
  "inputMaterials" jsonb DEFAULT '{}'::jsonb,
  "laborCost" numeric(12,2),
  "laborHours" numeric(6,2),
  "organizationId" text NOT NULL,
  "quantity" numeric(12,4),
  "responsibleUserId" text NOT NULL,
  "unit" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FeatureCatalog" (
  "billingType" "FeatureBillingType" DEFAULT 'INCLUDED_IN_PLAN'::"FeatureBillingType" NOT NULL,
  "category" "FeatureCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "defaultLimits" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "isAvailable" bool DEFAULT true NOT NULL,
  "key" text NOT NULL,
  "meteringType" "MeteringType" DEFAULT 'NONE'::"MeteringType" NOT NULL,
  "name" text NOT NULL,
  "publicationStatus" "FeatureStatus" DEFAULT 'DRAFT'::"FeatureStatus" NOT NULL,
  "requiredDependencies" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "standaloneAmount" int4,
  "standaloneCurrency" text,
  "standaloneInterval" "BillingInterval",
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FeatureDependency" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "dependsOnId" text NOT NULL,
  "featureId" text NOT NULL,
  "id" text NOT NULL,
  "required" bool DEFAULT true NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Field" (
  "areaHectares" numeric(10,2),
  "boundaryGeoJson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropType" text,
  "farmId" text NOT NULL,
  "fieldCode" text,
  "financeEntityId" text,
  "harvestDate" timestamp(3),
  "id" text NOT NULL,
  "name" text NOT NULL,
  "perimeterMeters" numeric(12,2),
  "plantingDate" timestamp(3),
  "status" "FieldStatus" DEFAULT 'ACTIVE'::"FieldStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FieldHistory" (
  "changeType" text NOT NULL,
  "changedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "changedBy" text,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "newValues" jsonb DEFAULT '{}'::jsonb,
  "oldValues" jsonb DEFAULT '{}'::jsonb,
  "organizationId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FinanceAuditEvent" (
  "action" text NOT NULL,
  "actorId" text NOT NULL,
  "entityId" text NOT NULL,
  "entityType" text NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "ipAddress" text,
  "newValues" jsonb DEFAULT '{}'::jsonb,
  "oldValues" jsonb DEFAULT '{}'::jsonb,
  "timestamp" timestamp(3) DEFAULT (now()) NOT NULL,
  "userAgent" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FinanceEntity" (
  "accountingPeriod" text,
  "country" text DEFAULT 'ID' NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "functionalCurrency" text DEFAULT 'IDR' NOT NULL,
  "id" text NOT NULL,
  "key" text NOT NULL,
  "name" text NOT NULL,
  "organizationId" text,
  "reportingCurrency" text DEFAULT 'IDR' NOT NULL,
  "scope" "FinanceScope" NOT NULL,
  "taxConfig" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FinanceRoleAssignment" (
  "assignedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "role" "FinanceRole" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."FinancialDocument" (
  "amount" numeric(36,18),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text,
  "documentNumber" text,
  "documentType" text NOT NULL,
  "fileType" text,
  "fileUrl" text,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "relatedEntityId" text,
  "relatedEntityType" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Harvest" (
  "acceptedQuantity" numeric(12,4),
  "batchCode" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropCycleId" text NOT NULL,
  "evidenceUrl" text,
  "farmId" text NOT NULL,
  "fieldId" text NOT NULL,
  "harvestDate" timestamp(3) NOT NULL,
  "harvestQuantity" numeric(12,4) NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "qualityGrade" "HarvestQualityGrade" NOT NULL,
  "rejectedQuantity" numeric(12,4),
  "responsibleUserId" text NOT NULL,
  "unit" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Infrastructure" (
  "boundaryGeoJson" text,
  "centroidGeoJson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "description" text,
  "elementType" "DigitalTwinElementType" NOT NULL,
  "farmId" text,
  "fieldId" text,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Integration" (
  "config" jsonb DEFAULT '{}'::jsonb,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "credentials" jsonb DEFAULT '{}'::jsonb,
  "id" text NOT NULL,
  "lastSyncedAt" timestamp(3),
  "organizationId" text NOT NULL,
  "provider" text NOT NULL,
  "status" "IntegrationStatus" DEFAULT 'DISCONNECTED'::"IntegrationStatus" NOT NULL,
  "type" "IntegrationType" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."InventoryItem" (
  "category" "InventoryCategory" NOT NULL,
  "costPerUnit" numeric(12,4),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "fieldId" text,
  "id" text NOT NULL,
  "minThreshold" numeric(12,4),
  "name" text NOT NULL,
  "quantity" numeric(12,4) NOT NULL,
  "supplierId" text,
  "unit" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."InventoryMovement" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "inventoryItemId" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "purchaseOrderId" text,
  "quantity" numeric(12,4) NOT NULL,
  "referenceId" text,
  "type" "InventoryMovementType" NOT NULL,
  "unitCost" numeric(12,4),
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Invoice" (
  "amount" int4 NOT NULL,
  "billingAccountId" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text NOT NULL,
  "dueAt" timestamp(3),
  "id" text NOT NULL,
  "metadata" jsonb,
  "number" text NOT NULL,
  "paidAt" timestamp(3),
  "pdfUrl" text,
  "status" "InvoiceStatus" DEFAULT 'DRAFT'::"InvoiceStatus" NOT NULL,
  "subscriptionId" text,
  "taxAmount" int4 DEFAULT 0 NOT NULL,
  "totalAmount" int4 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."IrrigationZone" (
  "areaHectares" numeric(10,2),
  "boundaryGeoJson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "fieldId" text NOT NULL,
  "flowRateLps" numeric(10,2),
  "id" text NOT NULL,
  "irrigationType" text,
  "organizationId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "waterSource" text,
  "zoneCode" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."JournalEntry" (
  "accountingDate" timestamp(3) NOT NULL,
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "financeEntityId" text NOT NULL,
  "id" text NOT NULL,
  "journalNumber" text NOT NULL,
  "legalEntityId" text NOT NULL,
  "reversalOfId" text,
  "sourceDocumentId" text,
  "sourceDocumentType" text,
  "status" "JournalEntryStatus" DEFAULT 'DRAFT'::"JournalEntryStatus" NOT NULL,
  "totalCredit" numeric(36,18) NOT NULL,
  "totalDebit" numeric(36,18) NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."JournalLine" (
  "chartOfAccountId" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "credit" numeric(36,18) DEFAULT '0.000000000000000000'::numeric(36,18) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "debit" numeric(36,18) DEFAULT '0.000000000000000000'::numeric(36,18) NOT NULL,
  "description" text,
  "exchangeRate" numeric(36,18),
  "id" text NOT NULL,
  "journalEntryId" text NOT NULL,
  "reference" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."MarketplaceListing" (
  "category" "MarketplaceCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "images" jsonb DEFAULT '[]'::jsonb,
  "latitude" numeric(10,7),
  "location" text,
  "longitude" numeric(10,7),
  "metadata" jsonb DEFAULT '{}'::jsonb,
  "organizationId" text NOT NULL,
  "price" numeric(14,2) NOT NULL,
  "quantity" numeric(12,4),
  "sellerId" text NOT NULL,
  "status" "MarketplaceListingStatus" DEFAULT 'DRAFT'::"MarketplaceListingStatus" NOT NULL,
  "title" text NOT NULL,
  "unit" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Material" (
  "category" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "id" text NOT NULL,
  "materialCode" text,
  "minStockLevel" numeric(12,4),
  "name" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "reorderPoint" numeric(12,4),
  "specification" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "unitOfMeasureId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."MdmApprovalRequest" (
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "currentValues" jsonb DEFAULT '{}'::jsonb,
  "effectiveDate" timestamp(3),
  "entityId" text NOT NULL,
  "entityType" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "proposedValues" jsonb DEFAULT '{}'::jsonb,
  "rejectionReason" text,
  "requestType" text NOT NULL,
  "requestedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "requestedBy" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Membership" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "role" "MembershipRole" DEFAULT 'MEMBER'::"MembershipRole" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ModelVersion" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "metrics" jsonb DEFAULT '{}'::jsonb,
  "name" text NOT NULL,
  "trainedAt" timestamp(3),
  "type" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "version" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Organization" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "ownerId" text NOT NULL,
  "slug" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."OrganizationDepartment" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "headId" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "memberCount" int4 DEFAULT 0 NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."OrganizationProfile" (
  "address" text,
  "businessType" text,
  "city" text,
  "country" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "departments" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "documents" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "id" text NOT NULL,
  "industry" text,
  "logoUrl" text,
  "organizationId" text NOT NULL,
  "phone" text,
  "postalCode" text,
  "state" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "taxId" text,
  "updatedAt" timestamp(3) NOT NULL,
  "website" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."OrganizationSeat" (
  "assignedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "organizationId" text NOT NULL,
  "releasedAt" timestamp(3),
  "seatNumber" int4 NOT NULL,
  "userId" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Payment" (
  "amount" int4 NOT NULL,
  "billingAccountId" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text NOT NULL,
  "id" text NOT NULL,
  "metadata" jsonb,
  "paidAt" timestamp(3),
  "paymentMethod" text,
  "provider" "PaymentProvider" NOT NULL,
  "providerPaymentId" text,
  "refundAmount" int4,
  "refundedAt" timestamp(3),
  "status" "PaymentStatus" DEFAULT 'PENDING'::"PaymentStatus" NOT NULL,
  "subscriptionId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PaymentProviderCustomer" (
  "billingAccountId" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "organizationId" text,
  "provider" "PaymentProvider" NOT NULL,
  "providerCustomerId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PaymentProviderSubscription" (
  "cancelAtPeriodEnd" bool DEFAULT false NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currentPeriodEnd" timestamp(3),
  "currentPeriodStart" timestamp(3),
  "id" text NOT NULL,
  "provider" "PaymentProvider" NOT NULL,
  "providerSubscriptionId" text NOT NULL,
  "status" text NOT NULL,
  "subscriptionId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Permission" (
  "category" "PermissionCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "key" text NOT NULL,
  "name" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Plan" (
  "billingUnit" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "features" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "key" text NOT NULL,
  "limits" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "name" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PlanEntitlement" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "entitlementId" text NOT NULL,
  "id" text NOT NULL,
  "planId" text NOT NULL,
  "value" jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PlanPrice" (
  "amount" int4 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text NOT NULL,
  "effectiveDate" timestamp(3),
  "expirationDate" timestamp(3),
  "id" text NOT NULL,
  "interval" "BillingInterval" NOT NULL,
  "organizationId" text,
  "planId" text NOT NULL,
  "priceType" "PriceType" DEFAULT 'STANDARD'::"PriceType" NOT NULL,
  "status" "PriceStatus" DEFAULT 'PUBLISHED'::"PriceStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "updatedBy" text,
  "version" int4 DEFAULT 1 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PolygonOverlap" (
  "detectedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "fieldIdA" text NOT NULL,
  "fieldIdB" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "overlapAreaHectares" numeric(10,2) NOT NULL,
  "overlapPercent" numeric(5,2),
  "resolvedAt" timestamp(3),
  "resolvedBy" text,
  "severity" "OverlapSeverity" DEFAULT 'LOW'::"OverlapSeverity" NOT NULL,
  "status" text DEFAULT 'OPEN' NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PriceApprovalRequest" (
  "approvedAt" timestamp(3),
  "approvedBy" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "effectiveDate" timestamp(3),
  "id" text NOT NULL,
  "planPriceId" text NOT NULL,
  "publishedAt" timestamp(3),
  "rejectionReason" text,
  "requestedAt" timestamp(3),
  "requestedBy" text,
  "scheduledPublishAt" timestamp(3),
  "status" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "version" int4 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PriceAuditLogEntry" (
  "action" text NOT NULL,
  "actorId" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "newValues" jsonb DEFAULT '{}'::jsonb,
  "oldValues" jsonb DEFAULT '{}'::jsonb,
  "planPriceId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PurchaseOrder" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdById" text,
  "expectedDelivery" timestamp(3),
  "id" text NOT NULL,
  "notes" text,
  "orderDate" timestamp(3) DEFAULT (now()) NOT NULL,
  "organizationId" text NOT NULL,
  "poNumber" text NOT NULL,
  "receivedDate" timestamp(3),
  "status" "PurchaseOrderStatus" DEFAULT 'DRAFT'::"PurchaseOrderStatus" NOT NULL,
  "supplierId" text NOT NULL,
  "totalAmount" numeric(12,2),
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."PurchaseOrderItem" (
  "category" "InventoryCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "inventoryItemId" text,
  "itemName" text NOT NULL,
  "notes" text,
  "purchaseOrderId" text NOT NULL,
  "quantityOrdered" numeric(12,4) NOT NULL,
  "quantityReceived" numeric(12,4),
  "totalCost" numeric(12,4) NOT NULL,
  "unit" text NOT NULL,
  "unitCost" numeric(12,4) NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."ReconciliationMatch" (
  "bankReconciliationId" text NOT NULL,
  "bankTransactionId" text,
  "confidenceScore" numeric(5,2),
  "createdBy" text,
  "id" text NOT NULL,
  "invoiceId" text,
  "journalEntryId" text,
  "matchReason" text,
  "matchStatus" "ReconciliationStatus" DEFAULT 'UNMATCHED'::"ReconciliationStatus" NOT NULL,
  "matchType" text,
  "matchedAmount" numeric(36,18),
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."RolePermission" (
  "grantedAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "grantedBy" text,
  "id" text NOT NULL,
  "permissionId" text NOT NULL,
  "role" "PlatformRole" NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SLACalendar" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "date" timestamp(3) NOT NULL,
  "description" text,
  "endTime" text,
  "id" text NOT NULL,
  "isWorkingDay" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "startTime" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SLAEvent" (
  "createdBy" text,
  "escalatedToId" text,
  "eventType" "SLAEventType" NOT NULL,
  "id" text NOT NULL,
  "minutesElapsed" int4,
  "occurredAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "organizationId" text NOT NULL,
  "policyId" text,
  "resolvedAt" timestamp(3),
  "ticketId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SLAPolicy" (
  "businessHoursOnly" bool DEFAULT true NOT NULL,
  "category" "SupportTicketCategory" NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "name" text NOT NULL,
  "organizationId" text NOT NULL,
  "priority" "SupportTicketPriority" NOT NULL,
  "resolutionTimeMinutes" int4 NOT NULL,
  "responseTimeMinutes" int4 NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SatelliteImagery" (
  "captureDate" timestamp(3) NOT NULL,
  "cloudCover" numeric(5,2),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "evi" numeric(6,4),
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "imageUrl" text,
  "metadata" jsonb DEFAULT '{}'::jsonb,
  "ndvi" numeric(6,4),
  "observationType" "ObservationType" DEFAULT 'SATELLITE'::"ObservationType" NOT NULL,
  "source" "SatelliteImagerySource" NOT NULL,
  "status" "SatelliteImageryStatus" DEFAULT 'PENDING'::"SatelliteImageryStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SoilAnalysis" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "moistureContent" numeric(5,2),
  "nitrogen" numeric(8,2),
  "notes" text,
  "organicMatter" numeric(5,2),
  "phLevel" numeric(4,2),
  "phosphorus" numeric(8,2),
  "potassium" numeric(8,2),
  "sampleDate" timestamp(3) DEFAULT (now()) NOT NULL,
  "soilType" "SoilType",
  "status" "SoilAnalysisStatus" DEFAULT 'PENDING'::"SoilAnalysisStatus" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SoilZone" (
  "areaHectares" numeric(10,2),
  "boundaryGeoJson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "organicMatter" numeric(5,2),
  "organizationId" text NOT NULL,
  "phLevel" numeric(4,2),
  "soilType" text,
  "updatedAt" timestamp(3) NOT NULL,
  "zoneCode" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SpatialChangeDetection" (
  "afterImageUrl" text,
  "beforeImageUrl" text,
  "changeAreaHectares" numeric(10,2),
  "changeType" "ChangeType" NOT NULL,
  "confidence" numeric(5,4),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "description" text,
  "detectionDate" timestamp(3) NOT NULL,
  "fieldId" text NOT NULL,
  "id" text NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb,
  "organizationId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Subscription" (
  "amount" int4 NOT NULL,
  "areaHectares" numeric(12,4),
  "autoRenew" bool DEFAULT true NOT NULL,
  "billingAccountId" text,
  "cancelAtPeriodEnd" bool DEFAULT false NOT NULL,
  "canceledAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "currentPeriodEnd" timestamp(3) NOT NULL,
  "currentPeriodStart" timestamp(3) DEFAULT (now()) NOT NULL,
  "failedPaymentCount" int4 DEFAULT 0 NOT NULL,
  "gracePeriodEnd" timestamp(3),
  "id" text NOT NULL,
  "interval" "BillingInterval" DEFAULT 'MONTHLY'::"BillingInterval" NOT NULL,
  "maxSeats" int4,
  "organizationId" text,
  "plan" "BillingPlan" NOT NULL,
  "providerCustomerId" text,
  "providerSubscriptionId" text,
  "seats" int4 DEFAULT 1 NOT NULL,
  "status" "SubscriptionStatus" DEFAULT 'ACTIVE'::"SubscriptionStatus" NOT NULL,
  "suspendedAt" timestamp(3),
  "trialEnd" timestamp(3),
  "trialStart" timestamp(3),
  "updatedAt" timestamp(3) NOT NULL,
  "userId" text,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SubscriptionAddOn" (
  "addOnId" text NOT NULL,
  "amountMinor" int4 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "id" text NOT NULL,
  "quantity" int4 DEFAULT 1 NOT NULL,
  "status" "SubscriptionAddOnStatus" DEFAULT 'ACTIVE'::"SubscriptionAddOnStatus" NOT NULL,
  "subscriptionId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SubscriptionItem" (
  "amount" int4 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "id" text NOT NULL,
  "interval" "BillingInterval" DEFAULT 'MONTHLY'::"BillingInterval" NOT NULL,
  "plan" "BillingPlan" NOT NULL,
  "quantity" int4 DEFAULT 1 NOT NULL,
  "subscriptionId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SubscriptionPlanChange" (
  "amountMinor" int4 DEFAULT 0 NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "effectiveDate" timestamp(3) NOT NULL,
  "fromPlan" "BillingPlan" NOT NULL,
  "id" text NOT NULL,
  "proration" "ProrationMode" DEFAULT 'PRORATE'::"ProrationMode" NOT NULL,
  "status" "PlanChangeStatus" DEFAULT 'PENDING'::"PlanChangeStatus" NOT NULL,
  "subscriptionId" text NOT NULL,
  "timing" "PlanChangeTiming" DEFAULT 'IMMEDIATE'::"PlanChangeTiming" NOT NULL,
  "toPlan" "BillingPlan" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."Supplier" (
  "address" text,
  "contactPerson" text,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "email" text,
  "id" text NOT NULL,
  "name" text NOT NULL,
  "notes" text,
  "organizationId" text NOT NULL,
  "phone" text,
  "status" "SupplierStatus" DEFAULT 'ACTIVE'::"SupplierStatus" NOT NULL,
  "taxId" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SupportAIAnalysis" (
  "analysisType" text NOT NULL,
  "confidence" int4,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "modelVersion" text,
  "organizationId" text NOT NULL,
  "result" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" "SupportAIAnalysisStatus" DEFAULT 'PENDING'::"SupportAIAnalysisStatus" NOT NULL,
  "ticketId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SupportTicket" (
  "assigneeId" text,
  "category" "SupportTicketCategory" NOT NULL,
  "closedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "customerLifecycleId" text,
  "description" text NOT NULL,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "priority" "SupportTicketPriority" DEFAULT 'NORMAL'::"SupportTicketPriority" NOT NULL,
  "requesterId" text NOT NULL,
  "resolvedAt" timestamp(3),
  "satisfactionComment" text,
  "satisfactionRating" int4,
  "slaDueAt" timestamp(3),
  "status" "SupportTicketStatus" DEFAULT 'OPEN'::"SupportTicketStatus" NOT NULL,
  "subject" text NOT NULL,
  "ticketNumber" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."SupportTicketComment" (
  "authorId" text NOT NULL,
  "content" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "isInternal" bool DEFAULT false NOT NULL,
  "ticketId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."TerrainElevation" (
  "capturedAt" timestamp(3),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "elevationM" numeric(8,2) NOT NULL,
  "fieldId" text,
  "id" text NOT NULL,
  "latitude" numeric(10,7) NOT NULL,
  "longitude" numeric(10,7) NOT NULL,
  "organizationId" text NOT NULL,
  "source" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."TraceabilityBatch" (
  "batchCode" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "cropCycleId" text,
  "id" text NOT NULL,
  "productName" text NOT NULL,
  "quantity" numeric(12,4),
  "status" "TraceabilityStatus" DEFAULT 'PLANTED'::"TraceabilityStatus" NOT NULL,
  "unit" text,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."TraceabilityEvent" (
  "actorId" text,
  "eventType" text NOT NULL,
  "evidenceUrl" text,
  "id" text NOT NULL,
  "location" text,
  "metadata" jsonb DEFAULT '{}'::jsonb,
  "notes" text,
  "timestamp" timestamp(3) DEFAULT (now()) NOT NULL,
  "traceabilityBatchId" text NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."UnitOfMeasure" (
  "code" text NOT NULL,
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "createdBy" text,
  "id" text NOT NULL,
  "isActive" bool DEFAULT true NOT NULL,
  "isSystem" bool DEFAULT false NOT NULL,
  "name" text NOT NULL,
  "organizationId" text,
  "symbol" text,
  "type" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."UsageCounter" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "id" text NOT NULL,
  "metric" text NOT NULL,
  "periodEnd" timestamp(3) NOT NULL,
  "periodStart" timestamp(3) NOT NULL,
  "subscriptionId" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  "value" int4 DEFAULT 0 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."User" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "email" text NOT NULL,
  "id" text NOT NULL,
  "name" text,
  "passwordHash" text,
  "role" "UserRole" DEFAULT 'FARMER'::"UserRole" NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."WebhookEvent" (
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "eventId" text NOT NULL,
  "eventType" text NOT NULL,
  "id" text NOT NULL,
  "payload" jsonb NOT NULL,
  "processed" bool DEFAULT false NOT NULL,
  "processedAt" timestamp(3),
  "provider" "PaymentProvider" NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "public"."WorkOrder" (
  "assignedToId" text,
  "completedDate" timestamp(3),
  "cost" numeric(12,2),
  "createdAt" timestamp(3) DEFAULT (now()) NOT NULL,
  "description" text,
  "fieldId" text,
  "id" text NOT NULL,
  "organizationId" text NOT NULL,
  "priority" "WorkOrderPriority" DEFAULT 'MEDIUM'::"WorkOrderPriority" NOT NULL,
  "scheduledDate" timestamp(3),
  "status" "WorkOrderStatus" DEFAULT 'OPEN'::"WorkOrderStatus" NOT NULL,
  "title" text NOT NULL,
  "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE INDEX "AIPrediction_cropCycleId_idx" ON "public"."AIPrediction" ("cropCycleId");
CREATE INDEX "AIPrediction_fieldId_idx" ON "public"."AIPrediction" ("fieldId");
CREATE INDEX "AIPrediction_modelVersionId_idx" ON "public"."AIPrediction" ("modelVersionId");
CREATE INDEX "AIPrediction_organizationId_idx" ON "public"."AIPrediction" ("organizationId");
CREATE INDEX "AIPrediction_predictedAt_idx" ON "public"."AIPrediction" ("predictedAt");
CREATE INDEX "AIPrediction_status_idx" ON "public"."AIPrediction" ("status");
CREATE INDEX "AIPrediction_type_idx" ON "public"."AIPrediction" ("type");
CREATE INDEX "AccountingPeriod_financeEntityId_idx" ON "public"."AccountingPeriod" ("financeEntityId");
CREATE UNIQUE INDEX "AccountingPeriod_financeEntityId_periodName_key" ON "public"."AccountingPeriod" ("financeEntityId", "periodName");
CREATE INDEX "AccountingPeriod_status_idx" ON "public"."AccountingPeriod" ("status");
CREATE INDEX "AccountsPayable_financeEntityId_idx" ON "public"."AccountsPayable" ("financeEntityId");
CREATE INDEX "AccountsPayable_status_idx" ON "public"."AccountsPayable" ("status");
CREATE INDEX "AccountsReceivable_financeEntityId_idx" ON "public"."AccountsReceivable" ("financeEntityId");
CREATE INDEX "AccountsReceivable_invoiceId_idx" ON "public"."AccountsReceivable" ("invoiceId");
CREATE INDEX "AccountsReceivable_status_idx" ON "public"."AccountsReceivable" ("status");
CREATE INDEX "AddOn_billingType_idx" ON "public"."AddOn" ("billingType");
CREATE INDEX "AddOn_isActive_idx" ON "public"."AddOn" ("isActive");
CREATE UNIQUE INDEX "AddOn_key_key" ON "public"."AddOn" ("key");
CREATE INDEX "AdministratorAuditLog_action_idx" ON "public"."AdministratorAuditLog" ("action");
CREATE INDEX "AdministratorAuditLog_actorId_idx" ON "public"."AdministratorAuditLog" ("actorId");
CREATE INDEX "AdministratorAuditLog_entityType_entityId_idx" ON "public"."AdministratorAuditLog" ("entityType", "entityId");
CREATE INDEX "AdministratorAuditLog_timestamp_idx" ON "public"."AdministratorAuditLog" ("timestamp");
CREATE INDEX "AdministratorInvitation_email_idx" ON "public"."AdministratorInvitation" ("email");
CREATE INDEX "AdministratorInvitation_expiresAt_idx" ON "public"."AdministratorInvitation" ("expiresAt");
CREATE INDEX "AdministratorInvitation_role_idx" ON "public"."AdministratorInvitation" ("role");
CREATE INDEX "AdministratorInvitation_token_idx" ON "public"."AdministratorInvitation" ("token");
CREATE UNIQUE INDEX "AdministratorInvitation_token_key" ON "public"."AdministratorInvitation" ("token");
CREATE INDEX "AdministratorMfa_isEnabled_idx" ON "public"."AdministratorMfa" ("isEnabled");
CREATE INDEX "AdministratorMfa_userId_idx" ON "public"."AdministratorMfa" ("userId");
CREATE UNIQUE INDEX "AdministratorMfa_userId_key" ON "public"."AdministratorMfa" ("userId");
CREATE INDEX "AdministratorSession_expiresAt_idx" ON "public"."AdministratorSession" ("expiresAt");
CREATE INDEX "AdministratorSession_token_idx" ON "public"."AdministratorSession" ("token");
CREATE UNIQUE INDEX "AdministratorSession_token_key" ON "public"."AdministratorSession" ("token");
CREATE INDEX "AdministratorSession_userId_idx" ON "public"."AdministratorSession" ("userId");
CREATE INDEX "AnalyticsDataQualityCheck_checkType_idx" ON "public"."AnalyticsDataQualityCheck" ("checkType");
CREATE INDEX "AnalyticsDataQualityCheck_checkedAt_idx" ON "public"."AnalyticsDataQualityCheck" ("checkedAt");
CREATE INDEX "AnalyticsDataQualityCheck_entityType_idx" ON "public"."AnalyticsDataQualityCheck" ("entityType");
CREATE INDEX "AnalyticsDataQualityCheck_organizationId_idx" ON "public"."AnalyticsDataQualityCheck" ("organizationId");
CREATE INDEX "AnalyticsDataQualityCheck_status_idx" ON "public"."AnalyticsDataQualityCheck" ("status");
CREATE INDEX "AnalyticsDimensionCurrency_code_idx" ON "public"."AnalyticsDimensionCurrency" ("code");
CREATE UNIQUE INDEX "AnalyticsDimensionCurrency_code_key" ON "public"."AnalyticsDimensionCurrency" ("code");
CREATE INDEX "AnalyticsDimensionCurrency_isActive_idx" ON "public"."AnalyticsDimensionCurrency" ("isActive");
CREATE INDEX "AnalyticsDimensionCurrency_isBase_idx" ON "public"."AnalyticsDimensionCurrency" ("isBase");
CREATE INDEX "AnalyticsDimensionCustomer_classification_idx" ON "public"."AnalyticsDimensionCustomer" ("classification");
CREATE INDEX "AnalyticsDimensionCustomer_customerLifecycleId_idx" ON "public"."AnalyticsDimensionCustomer" ("customerLifecycleId");
CREATE UNIQUE INDEX "AnalyticsDimensionCustomer_customerLifecycleId_key" ON "public"."AnalyticsDimensionCustomer" ("customerLifecycleId");
CREATE INDEX "AnalyticsDimensionCustomer_organizationId_idx" ON "public"."AnalyticsDimensionCustomer" ("organizationId");
CREATE INDEX "AnalyticsDimensionCustomer_stage_idx" ON "public"."AnalyticsDimensionCustomer" ("stage");
CREATE INDEX "AnalyticsDimensionDate_date_idx" ON "public"."AnalyticsDimensionDate" ("date");
CREATE UNIQUE INDEX "AnalyticsDimensionDate_date_key" ON "public"."AnalyticsDimensionDate" ("date");
CREATE INDEX "AnalyticsDimensionDate_year_month_idx" ON "public"."AnalyticsDimensionDate" ("year", "month");
CREATE INDEX "AnalyticsDimensionDate_year_quarter_idx" ON "public"."AnalyticsDimensionDate" ("year", "quarter");
CREATE INDEX "AnalyticsDimensionGeography_city_idx" ON "public"."AnalyticsDimensionGeography" ("city");
CREATE INDEX "AnalyticsDimensionGeography_country_idx" ON "public"."AnalyticsDimensionGeography" ("country");
CREATE INDEX "AnalyticsDimensionGeography_organizationId_idx" ON "public"."AnalyticsDimensionGeography" ("organizationId");
CREATE INDEX "AnalyticsDimensionGeography_state_idx" ON "public"."AnalyticsDimensionGeography" ("state");
CREATE INDEX "AnalyticsDimensionOrganization_country_idx" ON "public"."AnalyticsDimensionOrganization" ("country");
CREATE INDEX "AnalyticsDimensionOrganization_industry_idx" ON "public"."AnalyticsDimensionOrganization" ("industry");
CREATE INDEX "AnalyticsDimensionOrganization_organizationId_idx" ON "public"."AnalyticsDimensionOrganization" ("organizationId");
CREATE UNIQUE INDEX "AnalyticsDimensionOrganization_organizationId_key" ON "public"."AnalyticsDimensionOrganization" ("organizationId");
CREATE INDEX "AnalyticsDimensionSubscriptionPlan_currency_idx" ON "public"."AnalyticsDimensionSubscriptionPlan" ("currency");
CREATE INDEX "AnalyticsDimensionSubscriptionPlan_planId_idx" ON "public"."AnalyticsDimensionSubscriptionPlan" ("planId");
CREATE UNIQUE INDEX "AnalyticsDimensionSubscriptionPlan_planId_key" ON "public"."AnalyticsDimensionSubscriptionPlan" ("planId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_activityCategory_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("activityCategory");
CREATE INDEX "AnalyticsFactAgriculturalActivity_cropCycleId_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("cropCycleId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_dateId_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("dateId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_farmActivityId_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("farmActivityId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_harvestId_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("harvestId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_occurredAt_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("occurredAt");
CREATE INDEX "AnalyticsFactAgriculturalActivity_organizationId_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("organizationId");
CREATE INDEX "AnalyticsFactAgriculturalActivity_sourceRecordType_sourceRe_idx" ON "public"."AnalyticsFactAgriculturalActivity" ("sourceRecordType", "sourceRecordId");
CREATE UNIQUE INDEX "AnalyticsFactAgriculturalActivity_sourceRecordType_sourceRe_key" ON "public"."AnalyticsFactAgriculturalActivity" ("sourceRecordType", "sourceRecordId");
CREATE INDEX "AnalyticsFactCustomerActivity_activityDate_idx" ON "public"."AnalyticsFactCustomerActivity" ("activityDate");
CREATE INDEX "AnalyticsFactCustomerActivity_activityType_idx" ON "public"."AnalyticsFactCustomerActivity" ("activityType");
CREATE INDEX "AnalyticsFactCustomerActivity_customerLifecycleId_idx" ON "public"."AnalyticsFactCustomerActivity" ("customerLifecycleId");
CREATE INDEX "AnalyticsFactCustomerActivity_dateId_idx" ON "public"."AnalyticsFactCustomerActivity" ("dateId");
CREATE INDEX "AnalyticsFactCustomerActivity_organizationId_idx" ON "public"."AnalyticsFactCustomerActivity" ("organizationId");
CREATE INDEX "AnalyticsFactCustomerActivity_sourceRecordId_idx" ON "public"."AnalyticsFactCustomerActivity" ("sourceRecordId");
CREATE UNIQUE INDEX "AnalyticsFactCustomerActivity_sourceRecordId_key" ON "public"."AnalyticsFactCustomerActivity" ("sourceRecordId");
CREATE INDEX "AnalyticsFactInventoryMovement_dateId_idx" ON "public"."AnalyticsFactInventoryMovement" ("dateId");
CREATE INDEX "AnalyticsFactInventoryMovement_inventoryItemId_idx" ON "public"."AnalyticsFactInventoryMovement" ("inventoryItemId");
CREATE INDEX "AnalyticsFactInventoryMovement_movementType_idx" ON "public"."AnalyticsFactInventoryMovement" ("movementType");
CREATE INDEX "AnalyticsFactInventoryMovement_occurredAt_idx" ON "public"."AnalyticsFactInventoryMovement" ("occurredAt");
CREATE INDEX "AnalyticsFactInventoryMovement_organizationId_idx" ON "public"."AnalyticsFactInventoryMovement" ("organizationId");
CREATE INDEX "AnalyticsFactInventoryMovement_sourceRecordId_idx" ON "public"."AnalyticsFactInventoryMovement" ("sourceRecordId");
CREATE UNIQUE INDEX "AnalyticsFactInventoryMovement_sourceRecordId_key" ON "public"."AnalyticsFactInventoryMovement" ("sourceRecordId");
CREATE INDEX "AnalyticsFactRevenue_currency_idx" ON "public"."AnalyticsFactRevenue" ("currency");
CREATE INDEX "AnalyticsFactRevenue_customerLifecycleId_idx" ON "public"."AnalyticsFactRevenue" ("customerLifecycleId");
CREATE INDEX "AnalyticsFactRevenue_dateId_idx" ON "public"."AnalyticsFactRevenue" ("dateId");
CREATE INDEX "AnalyticsFactRevenue_factType_idx" ON "public"."AnalyticsFactRevenue" ("factType");
CREATE INDEX "AnalyticsFactRevenue_invoiceId_idx" ON "public"."AnalyticsFactRevenue" ("invoiceId");
CREATE INDEX "AnalyticsFactRevenue_occurredAt_idx" ON "public"."AnalyticsFactRevenue" ("occurredAt");
CREATE INDEX "AnalyticsFactRevenue_organizationId_idx" ON "public"."AnalyticsFactRevenue" ("organizationId");
CREATE INDEX "AnalyticsFactRevenue_paymentId_idx" ON "public"."AnalyticsFactRevenue" ("paymentId");
CREATE INDEX "AnalyticsFactRevenue_sourceRecordType_sourceRecordId_idx" ON "public"."AnalyticsFactRevenue" ("sourceRecordType", "sourceRecordId");
CREATE UNIQUE INDEX "AnalyticsFactRevenue_sourceRecordType_sourceRecordId_key" ON "public"."AnalyticsFactRevenue" ("sourceRecordType", "sourceRecordId");
CREATE INDEX "AnalyticsFactRevenue_subscriptionId_idx" ON "public"."AnalyticsFactRevenue" ("subscriptionId");
CREATE INDEX "AnalyticsFactSubscription_currency_idx" ON "public"."AnalyticsFactSubscription" ("currency");
CREATE INDEX "AnalyticsFactSubscription_customerLifecycleId_idx" ON "public"."AnalyticsFactSubscription" ("customerLifecycleId");
CREATE INDEX "AnalyticsFactSubscription_dateId_idx" ON "public"."AnalyticsFactSubscription" ("dateId");
CREATE INDEX "AnalyticsFactSubscription_eventType_idx" ON "public"."AnalyticsFactSubscription" ("eventType");
CREATE INDEX "AnalyticsFactSubscription_occurredAt_idx" ON "public"."AnalyticsFactSubscription" ("occurredAt");
CREATE INDEX "AnalyticsFactSubscription_organizationId_idx" ON "public"."AnalyticsFactSubscription" ("organizationId");
CREATE INDEX "AnalyticsFactSubscription_planId_idx" ON "public"."AnalyticsFactSubscription" ("planId");
CREATE INDEX "AnalyticsFactSubscription_sourceRecordId_idx" ON "public"."AnalyticsFactSubscription" ("sourceRecordId");
CREATE INDEX "AnalyticsFactSubscription_status_idx" ON "public"."AnalyticsFactSubscription" ("status");
CREATE UNIQUE INDEX "AnalyticsFactSubscription_subscriptionId_eventType_occurred_key" ON "public"."AnalyticsFactSubscription" ("subscriptionId", "eventType", "occurredAt");
CREATE INDEX "AnalyticsFactSubscription_subscriptionId_idx" ON "public"."AnalyticsFactSubscription" ("subscriptionId");
CREATE INDEX "AnalyticsFactSupportEvent_dateId_idx" ON "public"."AnalyticsFactSupportEvent" ("dateId");
CREATE INDEX "AnalyticsFactSupportEvent_eventType_idx" ON "public"."AnalyticsFactSupportEvent" ("eventType");
CREATE INDEX "AnalyticsFactSupportEvent_isBreach_idx" ON "public"."AnalyticsFactSupportEvent" ("isBreach");
CREATE INDEX "AnalyticsFactSupportEvent_occurredAt_idx" ON "public"."AnalyticsFactSupportEvent" ("occurredAt");
CREATE INDEX "AnalyticsFactSupportEvent_organizationId_idx" ON "public"."AnalyticsFactSupportEvent" ("organizationId");
CREATE INDEX "AnalyticsFactSupportEvent_priority_idx" ON "public"."AnalyticsFactSupportEvent" ("priority");
CREATE INDEX "AnalyticsFactSupportEvent_sourceRecordId_idx" ON "public"."AnalyticsFactSupportEvent" ("sourceRecordId");
CREATE UNIQUE INDEX "AnalyticsFactSupportEvent_sourceRecordId_key" ON "public"."AnalyticsFactSupportEvent" ("sourceRecordId");
CREATE INDEX "AnalyticsFactSupportEvent_ticketId_idx" ON "public"."AnalyticsFactSupportEvent" ("ticketId");
CREATE INDEX "AnalyticsMetricDefinition_category_idx" ON "public"."AnalyticsMetricDefinition" ("category");
CREATE INDEX "AnalyticsMetricDefinition_isActive_idx" ON "public"."AnalyticsMetricDefinition" ("isActive");
CREATE INDEX "AnalyticsMetricDefinition_key_idx" ON "public"."AnalyticsMetricDefinition" ("key");
CREATE UNIQUE INDEX "AnalyticsMetricDefinition_key_key" ON "public"."AnalyticsMetricDefinition" ("key");
CREATE INDEX "AnalyticsMetricDefinition_organizationId_idx" ON "public"."AnalyticsMetricDefinition" ("organizationId");
CREATE INDEX "AnalyticsRefreshJob_createdAt_idx" ON "public"."AnalyticsRefreshJob" ("createdAt");
CREATE INDEX "AnalyticsRefreshJob_jobType_idx" ON "public"."AnalyticsRefreshJob" ("jobType");
CREATE INDEX "AnalyticsRefreshJob_organizationId_idx" ON "public"."AnalyticsRefreshJob" ("organizationId");
CREATE INDEX "AnalyticsRefreshJob_status_idx" ON "public"."AnalyticsRefreshJob" ("status");
CREATE INDEX "AnalyticsSnapshot_calculatedAt_idx" ON "public"."AnalyticsSnapshot" ("calculatedAt");
CREATE INDEX "AnalyticsSnapshot_category_idx" ON "public"."AnalyticsSnapshot" ("category");
CREATE INDEX "AnalyticsSnapshot_granularity_idx" ON "public"."AnalyticsSnapshot" ("granularity");
CREATE INDEX "AnalyticsSnapshot_metricKey_idx" ON "public"."AnalyticsSnapshot" ("metricKey");
CREATE INDEX "AnalyticsSnapshot_organizationId_idx" ON "public"."AnalyticsSnapshot" ("organizationId");
CREATE UNIQUE INDEX "AnalyticsSnapshot_organizationId_metricKey_granularity_peri_key" ON "public"."AnalyticsSnapshot" ("organizationId", "metricKey", "granularity", "periodStart");
CREATE INDEX "AnalyticsSnapshot_periodStart_periodEnd_idx" ON "public"."AnalyticsSnapshot" ("periodStart", "periodEnd");
CREATE INDEX "ApprovalRequest_financeEntityId_idx" ON "public"."ApprovalRequest" ("financeEntityId");
CREATE INDEX "ApprovalRequest_referenceType_referenceId_idx" ON "public"."ApprovalRequest" ("referenceType", "referenceId");
CREATE INDEX "ApprovalRequest_status_idx" ON "public"."ApprovalRequest" ("status");
CREATE INDEX "ApprovalWorkflow_financeEntityId_idx" ON "public"."ApprovalWorkflow" ("financeEntityId");
CREATE INDEX "ApprovalWorkflow_isActive_idx" ON "public"."ApprovalWorkflow" ("isActive");
CREATE INDEX "BankAccount_bankConnectionId_idx" ON "public"."BankAccount" ("bankConnectionId");
CREATE INDEX "BankAccount_currency_idx" ON "public"."BankAccount" ("currency");
CREATE INDEX "BankAccount_financeEntityId_idx" ON "public"."BankAccount" ("financeEntityId");
CREATE INDEX "BankAccount_provider_idx" ON "public"."BankAccount" ("provider");
CREATE INDEX "BankConnection_connectionStatus_idx" ON "public"."BankConnection" ("connectionStatus");
CREATE INDEX "BankConnection_financeEntityId_idx" ON "public"."BankConnection" ("financeEntityId");
CREATE INDEX "BankConnection_provider_idx" ON "public"."BankConnection" ("provider");
CREATE INDEX "BankReconciliation_bankAccountId_idx" ON "public"."BankReconciliation" ("bankAccountId");
CREATE INDEX "BankReconciliation_financeEntityId_idx" ON "public"."BankReconciliation" ("financeEntityId");
CREATE INDEX "BankReconciliation_status_idx" ON "public"."BankReconciliation" ("status");
CREATE INDEX "BankStatementImport_bankAccountId_idx" ON "public"."BankStatementImport" ("bankAccountId");
CREATE INDEX "BankStatementImport_financeEntityId_idx" ON "public"."BankStatementImport" ("financeEntityId");
CREATE INDEX "BankStatementImport_importBatchId_idx" ON "public"."BankStatementImport" ("importBatchId");
CREATE INDEX "BankStatementImport_importStatus_idx" ON "public"."BankStatementImport" ("importStatus");
CREATE INDEX "BankSyncJob_bankConnectionId_idx" ON "public"."BankSyncJob" ("bankConnectionId");
CREATE INDEX "BankSyncJob_status_idx" ON "public"."BankSyncJob" ("status");
CREATE INDEX "BankTransaction_bankAccountId_idx" ON "public"."BankTransaction" ("bankAccountId");
CREATE INDEX "BankTransaction_externalTransactionId_idx" ON "public"."BankTransaction" ("externalTransactionId");
CREATE INDEX "BankTransaction_financeEntityId_idx" ON "public"."BankTransaction" ("financeEntityId");
CREATE INDEX "BankTransaction_isReconciled_idx" ON "public"."BankTransaction" ("isReconciled");
CREATE INDEX "BankTransaction_transactionDate_idx" ON "public"."BankTransaction" ("transactionDate");
CREATE UNIQUE INDEX "BillingAccount_organizationId_key" ON "public"."BillingAccount" ("organizationId");
CREATE UNIQUE INDEX "BillingAccount_ownerId_key" ON "public"."BillingAccount" ("ownerId");
CREATE UNIQUE INDEX "BillingAddress_billingAccountId_key" ON "public"."BillingAddress" ("billingAccountId");
CREATE UNIQUE INDEX "BillingAddress_organizationId_key" ON "public"."BillingAddress" ("organizationId");
CREATE UNIQUE INDEX "BillingAddress_userId_key" ON "public"."BillingAddress" ("userId");
CREATE INDEX "Budget_financeEntityId_idx" ON "public"."Budget" ("financeEntityId");
CREATE INDEX "Budget_status_idx" ON "public"."Budget" ("status");
CREATE INDEX "ChartOfAccount_accountType_idx" ON "public"."ChartOfAccount" ("accountType");
CREATE INDEX "ChartOfAccount_code_idx" ON "public"."ChartOfAccount" ("code");
CREATE INDEX "ChartOfAccount_financeEntityId_idx" ON "public"."ChartOfAccount" ("financeEntityId");
CREATE INDEX "ChartOfAccount_parentId_idx" ON "public"."ChartOfAccount" ("parentId");
CREATE INDEX "CropCategory_name_idx" ON "public"."CropCategory" ("name");
CREATE INDEX "CropCategory_organizationId_idx" ON "public"."CropCategory" ("organizationId");
CREATE INDEX "CropCycle_cropVarietyId_idx" ON "public"."CropCycle" ("cropVarietyId");
CREATE INDEX "CropCycle_farmId_idx" ON "public"."CropCycle" ("farmId");
CREATE INDEX "CropCycle_fieldId_idx" ON "public"."CropCycle" ("fieldId");
CREATE INDEX "CropCycle_organizationId_idx" ON "public"."CropCycle" ("organizationId");
CREATE INDEX "CropCycle_responsibleUserId_idx" ON "public"."CropCycle" ("responsibleUserId");
CREATE INDEX "CropCycle_status_idx" ON "public"."CropCycle" ("status");
CREATE INDEX "CropVariety_categoryId_idx" ON "public"."CropVariety" ("categoryId");
CREATE INDEX "CropVariety_name_idx" ON "public"."CropVariety" ("name");
CREATE INDEX "CropVariety_status_idx" ON "public"."CropVariety" ("status");
CREATE INDEX "CryptoAsset_symbol_idx" ON "public"."CryptoAsset" ("symbol");
CREATE UNIQUE INDEX "CryptoAsset_symbol_key" ON "public"."CryptoAsset" ("symbol");
CREATE INDEX "CryptoConversion_organizationId_idx" ON "public"."CryptoConversion" ("organizationId");
CREATE INDEX "CryptoConversion_status_idx" ON "public"."CryptoConversion" ("status");
CREATE INDEX "CryptoConversion_userId_idx" ON "public"."CryptoConversion" ("userId");
CREATE INDEX "CryptoExchangeConnection_exchangeName_idx" ON "public"."CryptoExchangeConnection" ("exchangeName");
CREATE INDEX "CryptoExchangeConnection_financeEntityId_idx" ON "public"."CryptoExchangeConnection" ("financeEntityId");
CREATE INDEX "CryptoPayment_organizationId_idx" ON "public"."CryptoPayment" ("organizationId");
CREATE INDEX "CryptoPayment_status_idx" ON "public"."CryptoPayment" ("status");
CREATE UNIQUE INDEX "CryptoPayment_txHash_key" ON "public"."CryptoPayment" ("txHash");
CREATE INDEX "CryptoPayment_userId_idx" ON "public"."CryptoPayment" ("userId");
CREATE INDEX "CryptoTransaction_cryptoWalletReferenceId_idx" ON "public"."CryptoTransaction" ("cryptoWalletReferenceId");
CREATE INDEX "CryptoTransaction_financeEntityId_idx" ON "public"."CryptoTransaction" ("financeEntityId");
CREATE INDEX "CryptoTransaction_importBatchId_idx" ON "public"."CryptoTransaction" ("importBatchId");
CREATE INDEX "CryptoTransaction_transactionType_idx" ON "public"."CryptoTransaction" ("transactionType");
CREATE UNIQUE INDEX "CryptoTransaction_txHash_key" ON "public"."CryptoTransaction" ("txHash");
CREATE INDEX "CryptoValuation_cryptoAssetId_idx" ON "public"."CryptoValuation" ("cryptoAssetId");
CREATE INDEX "CryptoValuation_financeEntityId_idx" ON "public"."CryptoValuation" ("financeEntityId");
CREATE INDEX "CryptoValuation_timestamp_idx" ON "public"."CryptoValuation" ("timestamp");
CREATE UNIQUE INDEX "CryptoWallet_address_key" ON "public"."CryptoWallet" ("address");
CREATE INDEX "CryptoWallet_asset_network_idx" ON "public"."CryptoWallet" ("asset", "network");
CREATE INDEX "CryptoWallet_organizationId_idx" ON "public"."CryptoWallet" ("organizationId");
CREATE INDEX "CryptoWallet_userId_idx" ON "public"."CryptoWallet" ("userId");
CREATE INDEX "CryptoWalletReference_cryptoAssetId_idx" ON "public"."CryptoWalletReference" ("cryptoAssetId");
CREATE INDEX "CryptoWalletReference_financeEntityId_idx" ON "public"."CryptoWalletReference" ("financeEntityId");
CREATE UNIQUE INDEX "CryptoWalletReference_walletAddress_key" ON "public"."CryptoWalletReference" ("walletAddress");
CREATE INDEX "Currency_code_idx" ON "public"."Currency" ("code");
CREATE UNIQUE INDEX "Currency_code_key" ON "public"."Currency" ("code");
CREATE INDEX "Currency_isActive_idx" ON "public"."Currency" ("isActive");
CREATE INDEX "Currency_isBase_idx" ON "public"."Currency" ("isBase");
CREATE UNIQUE INDEX "CurrencyRate_baseAsset_quoteAsset_key" ON "public"."CurrencyRate" ("baseAsset", "quoteAsset");
CREATE INDEX "CurrencyRate_fetchedAt_idx" ON "public"."CurrencyRate" ("fetchedAt");
CREATE INDEX "Customer_customerCode_idx" ON "public"."Customer" ("customerCode");
CREATE UNIQUE INDEX "Customer_customerCode_key" ON "public"."Customer" ("customerCode");
CREATE INDEX "Customer_name_idx" ON "public"."Customer" ("name");
CREATE INDEX "Customer_organizationId_idx" ON "public"."Customer" ("organizationId");
CREATE INDEX "Customer_status_idx" ON "public"."Customer" ("status");
CREATE INDEX "CustomerActivity_activityDate_idx" ON "public"."CustomerActivity" ("activityDate");
CREATE INDEX "CustomerActivity_customerLifecycleId_idx" ON "public"."CustomerActivity" ("customerLifecycleId");
CREATE INDEX "CustomerActivity_organizationId_idx" ON "public"."CustomerActivity" ("organizationId");
CREATE INDEX "CustomerDocument_category_idx" ON "public"."CustomerDocument" ("category");
CREATE INDEX "CustomerDocument_customerLifecycleId_idx" ON "public"."CustomerDocument" ("customerLifecycleId");
CREATE INDEX "CustomerDocument_organizationId_idx" ON "public"."CustomerDocument" ("organizationId");
CREATE INDEX "CustomerDocument_supportTicketId_idx" ON "public"."CustomerDocument" ("supportTicketId");
CREATE INDEX "CustomerEngagementEvent_customerLifecycleId_idx" ON "public"."CustomerEngagementEvent" ("customerLifecycleId");
CREATE INDEX "CustomerEngagementEvent_eventType_idx" ON "public"."CustomerEngagementEvent" ("eventType");
CREATE INDEX "CustomerEngagementEvent_occurredAt_idx" ON "public"."CustomerEngagementEvent" ("occurredAt");
CREATE INDEX "CustomerEngagementEvent_organizationId_idx" ON "public"."CustomerEngagementEvent" ("organizationId");
CREATE INDEX "CustomerFollowUp_customerLifecycleId_idx" ON "public"."CustomerFollowUp" ("customerLifecycleId");
CREATE INDEX "CustomerFollowUp_dueDate_idx" ON "public"."CustomerFollowUp" ("dueDate");
CREATE INDEX "CustomerFollowUp_organizationId_idx" ON "public"."CustomerFollowUp" ("organizationId");
CREATE INDEX "CustomerFollowUp_status_idx" ON "public"."CustomerFollowUp" ("status");
CREATE INDEX "CustomerHealthScore_customerLifecycleId_idx" ON "public"."CustomerHealthScore" ("customerLifecycleId");
CREATE INDEX "CustomerHealthScore_level_idx" ON "public"."CustomerHealthScore" ("level");
CREATE INDEX "CustomerHealthScore_organizationId_idx" ON "public"."CustomerHealthScore" ("organizationId");
CREATE INDEX "CustomerHealthScore_score_idx" ON "public"."CustomerHealthScore" ("score");
CREATE INDEX "CustomerIntelligenceSnapshot_calculatedAt_idx" ON "public"."CustomerIntelligenceSnapshot" ("calculatedAt");
CREATE INDEX "CustomerIntelligenceSnapshot_customerLifecycleId_idx" ON "public"."CustomerIntelligenceSnapshot" ("customerLifecycleId");
CREATE INDEX "CustomerIntelligenceSnapshot_intelligenceType_idx" ON "public"."CustomerIntelligenceSnapshot" ("intelligenceType");
CREATE INDEX "CustomerIntelligenceSnapshot_level_idx" ON "public"."CustomerIntelligenceSnapshot" ("level");
CREATE INDEX "CustomerIntelligenceSnapshot_organizationId_idx" ON "public"."CustomerIntelligenceSnapshot" ("organizationId");
CREATE INDEX "CustomerLifecycle_accountManagerId_idx" ON "public"."CustomerLifecycle" ("accountManagerId");
CREATE INDEX "CustomerLifecycle_customerId_idx" ON "public"."CustomerLifecycle" ("customerId");
CREATE INDEX "CustomerLifecycle_organizationId_idx" ON "public"."CustomerLifecycle" ("organizationId");
CREATE INDEX "CustomerLifecycle_stage_idx" ON "public"."CustomerLifecycle" ("stage");
CREATE INDEX "CustomerNote_customerLifecycleId_idx" ON "public"."CustomerNote" ("customerLifecycleId");
CREATE INDEX "CustomerNote_organizationId_idx" ON "public"."CustomerNote" ("organizationId");
CREATE INDEX "CustomerNotification_isRead_idx" ON "public"."CustomerNotification" ("isRead");
CREATE INDEX "CustomerNotification_organizationId_idx" ON "public"."CustomerNotification" ("organizationId");
CREATE INDEX "CustomerNotification_type_idx" ON "public"."CustomerNotification" ("type");
CREATE INDEX "CustomerNotification_userId_idx" ON "public"."CustomerNotification" ("userId");
CREATE INDEX "CustomerOnboarding_organizationId_idx" ON "public"."CustomerOnboarding" ("organizationId");
CREATE INDEX "CustomerOnboarding_status_idx" ON "public"."CustomerOnboarding" ("status");
CREATE INDEX "CustomerOnboarding_userId_idx" ON "public"."CustomerOnboarding" ("userId");
CREATE INDEX "CustomerRiskAssessment_assessedAt_idx" ON "public"."CustomerRiskAssessment" ("assessedAt");
CREATE INDEX "CustomerRiskAssessment_customerLifecycleId_idx" ON "public"."CustomerRiskAssessment" ("customerLifecycleId");
CREATE INDEX "CustomerRiskAssessment_organizationId_idx" ON "public"."CustomerRiskAssessment" ("organizationId");
CREATE INDEX "CustomerRiskAssessment_riskLevel_idx" ON "public"."CustomerRiskAssessment" ("riskLevel");
CREATE INDEX "CustomerRiskAssessment_riskType_idx" ON "public"."CustomerRiskAssessment" ("riskType");
CREATE INDEX "CustomerSegment_isActive_idx" ON "public"."CustomerSegment" ("isActive");
CREATE INDEX "CustomerSegment_organizationId_idx" ON "public"."CustomerSegment" ("organizationId");
CREATE INDEX "CustomerSegment_segmentType_idx" ON "public"."CustomerSegment" ("segmentType");
CREATE INDEX "CustomerSegmentMembership_customerLifecycleId_idx" ON "public"."CustomerSegmentMembership" ("customerLifecycleId");
CREATE INDEX "CustomerSegmentMembership_organizationId_idx" ON "public"."CustomerSegmentMembership" ("organizationId");
CREATE UNIQUE INDEX "CustomerSegmentMembership_segmentId_customerLifecycleId_key" ON "public"."CustomerSegmentMembership" ("segmentId", "customerLifecycleId");
CREATE INDEX "CustomerSegmentMembership_segmentId_idx" ON "public"."CustomerSegmentMembership" ("segmentId");
CREATE INDEX "CustomerSuccessMilestone_planId_idx" ON "public"."CustomerSuccessMilestone" ("planId");
CREATE INDEX "CustomerSuccessMilestone_status_idx" ON "public"."CustomerSuccessMilestone" ("status");
CREATE INDEX "CustomerSuccessPlan_customerLifecycleId_idx" ON "public"."CustomerSuccessPlan" ("customerLifecycleId");
CREATE INDEX "CustomerSuccessPlan_organizationId_idx" ON "public"."CustomerSuccessPlan" ("organizationId");
CREATE INDEX "CustomerSuccessPlan_status_idx" ON "public"."CustomerSuccessPlan" ("status");
CREATE INDEX "CustomerSuccessTask_assigneeId_idx" ON "public"."CustomerSuccessTask" ("assigneeId");
CREATE INDEX "CustomerSuccessTask_customerLifecycleId_idx" ON "public"."CustomerSuccessTask" ("customerLifecycleId");
CREATE INDEX "CustomerSuccessTask_dueDate_idx" ON "public"."CustomerSuccessTask" ("dueDate");
CREATE INDEX "CustomerSuccessTask_organizationId_idx" ON "public"."CustomerSuccessTask" ("organizationId");
CREATE INDEX "CustomerSuccessTask_planId_idx" ON "public"."CustomerSuccessTask" ("planId");
CREATE INDEX "CustomerSuccessTask_priority_idx" ON "public"."CustomerSuccessTask" ("priority");
CREATE INDEX "CustomerSuccessTask_status_idx" ON "public"."CustomerSuccessTask" ("status");
CREATE INDEX "DataLineage_organizationId_idx" ON "public"."DataLineage" ("organizationId");
CREATE INDEX "DataLineage_sourceEntityType_sourceEntityId_idx" ON "public"."DataLineage" ("sourceEntityType", "sourceEntityId");
CREATE INDEX "DataLineage_targetEntityType_targetEntityId_idx" ON "public"."DataLineage" ("targetEntityType", "targetEntityId");
CREATE INDEX "DataQualityIssue_entityType_entityId_idx" ON "public"."DataQualityIssue" ("entityType", "entityId");
CREATE INDEX "DataQualityIssue_issueType_idx" ON "public"."DataQualityIssue" ("issueType");
CREATE INDEX "DataQualityIssue_organizationId_idx" ON "public"."DataQualityIssue" ("organizationId");
CREATE INDEX "DataQualityIssue_status_idx" ON "public"."DataQualityIssue" ("status");
CREATE INDEX "DigitalTwinSimulation_farmId_idx" ON "public"."DigitalTwinSimulation" ("farmId");
CREATE INDEX "DigitalTwinSimulation_fieldId_idx" ON "public"."DigitalTwinSimulation" ("fieldId");
CREATE INDEX "DigitalTwinSimulation_organizationId_idx" ON "public"."DigitalTwinSimulation" ("organizationId");
CREATE INDEX "DigitalTwinSimulation_simulationType_idx" ON "public"."DigitalTwinSimulation" ("simulationType");
CREATE INDEX "DigitalTwinSimulation_status_idx" ON "public"."DigitalTwinSimulation" ("status");
CREATE INDEX "DrainageZone_drainageType_idx" ON "public"."DrainageZone" ("drainageType");
CREATE INDEX "DrainageZone_fieldId_idx" ON "public"."DrainageZone" ("fieldId");
CREATE INDEX "DrainageZone_organizationId_idx" ON "public"."DrainageZone" ("organizationId");
CREATE INDEX "DuplicateRecord_entityType_entityId_idx" ON "public"."DuplicateRecord" ("entityType", "entityId");
CREATE INDEX "DuplicateRecord_organizationId_idx" ON "public"."DuplicateRecord" ("organizationId");
CREATE INDEX "DuplicateRecord_status_idx" ON "public"."DuplicateRecord" ("status");
CREATE UNIQUE INDEX "Entitlement_key_key" ON "public"."Entitlement" ("key");
CREATE INDEX "Equipment_equipmentCode_idx" ON "public"."Equipment" ("equipmentCode");
CREATE UNIQUE INDEX "Equipment_equipmentCode_key" ON "public"."Equipment" ("equipmentCode");
CREATE INDEX "Equipment_name_idx" ON "public"."Equipment" ("name");
CREATE INDEX "Equipment_organizationId_idx" ON "public"."Equipment" ("organizationId");
CREATE INDEX "Equipment_status_idx" ON "public"."Equipment" ("status");
CREATE UNIQUE INDEX "ExchangeRate_baseCurrency_quoteCurrency_fetchedAt_key" ON "public"."ExchangeRate" ("baseCurrency", "quoteCurrency", "fetchedAt");
CREATE INDEX "ExchangeRate_fetchedAt_idx" ON "public"."ExchangeRate" ("fetchedAt");
CREATE INDEX "Expense_expenseCategoryId_idx" ON "public"."Expense" ("expenseCategoryId");
CREATE INDEX "Expense_expenseDate_idx" ON "public"."Expense" ("expenseDate");
CREATE INDEX "Expense_financeEntityId_idx" ON "public"."Expense" ("financeEntityId");
CREATE INDEX "Expense_status_idx" ON "public"."Expense" ("status");
CREATE INDEX "ExpenseCategory_financeEntityId_idx" ON "public"."ExpenseCategory" ("financeEntityId");
CREATE INDEX "ExpenseCategory_parentId_idx" ON "public"."ExpenseCategory" ("parentId");
CREATE INDEX "Farm_financeEntityId_idx" ON "public"."Farm" ("financeEntityId");
CREATE INDEX "Farm_organizationId_idx" ON "public"."Farm" ("organizationId");
CREATE INDEX "Farm_userId_idx" ON "public"."Farm" ("userId");
CREATE INDEX "FarmActivity_activityDate_idx" ON "public"."FarmActivity" ("activityDate");
CREATE INDEX "FarmActivity_category_idx" ON "public"."FarmActivity" ("category");
CREATE INDEX "FarmActivity_cropCycleId_idx" ON "public"."FarmActivity" ("cropCycleId");
CREATE INDEX "FarmActivity_farmId_idx" ON "public"."FarmActivity" ("farmId");
CREATE INDEX "FarmActivity_fieldId_idx" ON "public"."FarmActivity" ("fieldId");
CREATE INDEX "FarmActivity_organizationId_idx" ON "public"."FarmActivity" ("organizationId");
CREATE INDEX "FarmActivity_responsibleUserId_idx" ON "public"."FarmActivity" ("responsibleUserId");
CREATE INDEX "FeatureCatalog_billingType_idx" ON "public"."FeatureCatalog" ("billingType");
CREATE INDEX "FeatureCatalog_category_idx" ON "public"."FeatureCatalog" ("category");
CREATE INDEX "FeatureCatalog_isAvailable_idx" ON "public"."FeatureCatalog" ("isAvailable");
CREATE UNIQUE INDEX "FeatureCatalog_key_key" ON "public"."FeatureCatalog" ("key");
CREATE INDEX "FeatureCatalog_publicationStatus_idx" ON "public"."FeatureCatalog" ("publicationStatus");
CREATE INDEX "FeatureDependency_dependsOnId_idx" ON "public"."FeatureDependency" ("dependsOnId");
CREATE UNIQUE INDEX "FeatureDependency_featureId_dependsOnId_key" ON "public"."FeatureDependency" ("featureId", "dependsOnId");
CREATE INDEX "Field_farmId_idx" ON "public"."Field" ("farmId");
CREATE UNIQUE INDEX "Field_fieldCode_key" ON "public"."Field" ("fieldCode");
CREATE INDEX "Field_financeEntityId_idx" ON "public"."Field" ("financeEntityId");
CREATE INDEX "FieldHistory_changeType_idx" ON "public"."FieldHistory" ("changeType");
CREATE INDEX "FieldHistory_changedAt_idx" ON "public"."FieldHistory" ("changedAt");
CREATE INDEX "FieldHistory_fieldId_idx" ON "public"."FieldHistory" ("fieldId");
CREATE INDEX "FieldHistory_organizationId_idx" ON "public"."FieldHistory" ("organizationId");
CREATE INDEX "FinanceAuditEvent_actorId_idx" ON "public"."FinanceAuditEvent" ("actorId");
CREATE INDEX "FinanceAuditEvent_entityType_entityId_idx" ON "public"."FinanceAuditEvent" ("entityType", "entityId");
CREATE INDEX "FinanceAuditEvent_financeEntityId_idx" ON "public"."FinanceAuditEvent" ("financeEntityId");
CREATE INDEX "FinanceAuditEvent_timestamp_idx" ON "public"."FinanceAuditEvent" ("timestamp");
CREATE UNIQUE INDEX "FinanceEntity_key_key" ON "public"."FinanceEntity" ("key");
CREATE INDEX "FinanceEntity_organizationId_idx" ON "public"."FinanceEntity" ("organizationId");
CREATE INDEX "FinanceEntity_scope_idx" ON "public"."FinanceEntity" ("scope");
CREATE INDEX "FinanceRoleAssignment_financeEntityId_idx" ON "public"."FinanceRoleAssignment" ("financeEntityId");
CREATE INDEX "FinanceRoleAssignment_role_idx" ON "public"."FinanceRoleAssignment" ("role");
CREATE UNIQUE INDEX "FinanceRoleAssignment_userId_financeEntityId_key" ON "public"."FinanceRoleAssignment" ("userId", "financeEntityId");
CREATE INDEX "FinancialDocument_documentType_idx" ON "public"."FinancialDocument" ("documentType");
CREATE INDEX "FinancialDocument_financeEntityId_idx" ON "public"."FinancialDocument" ("financeEntityId");
CREATE INDEX "FinancialDocument_relatedEntityType_relatedEntityId_idx" ON "public"."FinancialDocument" ("relatedEntityType", "relatedEntityId");
CREATE INDEX "Harvest_cropCycleId_idx" ON "public"."Harvest" ("cropCycleId");
CREATE INDEX "Harvest_farmId_idx" ON "public"."Harvest" ("farmId");
CREATE INDEX "Harvest_fieldId_idx" ON "public"."Harvest" ("fieldId");
CREATE INDEX "Harvest_harvestDate_idx" ON "public"."Harvest" ("harvestDate");
CREATE INDEX "Harvest_organizationId_idx" ON "public"."Harvest" ("organizationId");
CREATE INDEX "Harvest_qualityGrade_idx" ON "public"."Harvest" ("qualityGrade");
CREATE INDEX "Harvest_responsibleUserId_idx" ON "public"."Harvest" ("responsibleUserId");
CREATE INDEX "Infrastructure_elementType_idx" ON "public"."Infrastructure" ("elementType");
CREATE INDEX "Infrastructure_farmId_idx" ON "public"."Infrastructure" ("farmId");
CREATE INDEX "Infrastructure_fieldId_idx" ON "public"."Infrastructure" ("fieldId");
CREATE INDEX "Infrastructure_organizationId_idx" ON "public"."Infrastructure" ("organizationId");
CREATE INDEX "Integration_organizationId_idx" ON "public"."Integration" ("organizationId");
CREATE UNIQUE INDEX "Integration_organizationId_type_provider_key" ON "public"."Integration" ("organizationId", "type", "provider");
CREATE INDEX "Integration_status_idx" ON "public"."Integration" ("status");
CREATE INDEX "Integration_type_idx" ON "public"."Integration" ("type");
CREATE INDEX "InventoryItem_category_idx" ON "public"."InventoryItem" ("category");
CREATE INDEX "InventoryItem_fieldId_idx" ON "public"."InventoryItem" ("fieldId");
CREATE INDEX "InventoryItem_supplierId_idx" ON "public"."InventoryItem" ("supplierId");
CREATE INDEX "InventoryMovement_createdAt_idx" ON "public"."InventoryMovement" ("createdAt");
CREATE INDEX "InventoryMovement_inventoryItemId_idx" ON "public"."InventoryMovement" ("inventoryItemId");
CREATE INDEX "InventoryMovement_organizationId_idx" ON "public"."InventoryMovement" ("organizationId");
CREATE INDEX "InventoryMovement_purchaseOrderId_idx" ON "public"."InventoryMovement" ("purchaseOrderId");
CREATE INDEX "InventoryMovement_type_idx" ON "public"."InventoryMovement" ("type");
CREATE INDEX "Invoice_billingAccountId_idx" ON "public"."Invoice" ("billingAccountId");
CREATE INDEX "Invoice_number_idx" ON "public"."Invoice" ("number");
CREATE UNIQUE INDEX "Invoice_number_key" ON "public"."Invoice" ("number");
CREATE INDEX "Invoice_status_idx" ON "public"."Invoice" ("status");
CREATE INDEX "IrrigationZone_fieldId_idx" ON "public"."IrrigationZone" ("fieldId");
CREATE INDEX "IrrigationZone_irrigationType_idx" ON "public"."IrrigationZone" ("irrigationType");
CREATE INDEX "IrrigationZone_organizationId_idx" ON "public"."IrrigationZone" ("organizationId");
CREATE INDEX "JournalEntry_accountingDate_idx" ON "public"."JournalEntry" ("accountingDate");
CREATE INDEX "JournalEntry_financeEntityId_idx" ON "public"."JournalEntry" ("financeEntityId");
CREATE INDEX "JournalEntry_journalNumber_idx" ON "public"."JournalEntry" ("journalNumber");
CREATE UNIQUE INDEX "JournalEntry_journalNumber_key" ON "public"."JournalEntry" ("journalNumber");
CREATE INDEX "JournalEntry_legalEntityId_idx" ON "public"."JournalEntry" ("legalEntityId");
CREATE INDEX "JournalEntry_status_idx" ON "public"."JournalEntry" ("status");
CREATE INDEX "JournalLine_chartOfAccountId_idx" ON "public"."JournalLine" ("chartOfAccountId");
CREATE INDEX "JournalLine_journalEntryId_idx" ON "public"."JournalLine" ("journalEntryId");
CREATE INDEX "MarketplaceListing_category_idx" ON "public"."MarketplaceListing" ("category");
CREATE INDEX "MarketplaceListing_organizationId_idx" ON "public"."MarketplaceListing" ("organizationId");
CREATE INDEX "MarketplaceListing_sellerId_idx" ON "public"."MarketplaceListing" ("sellerId");
CREATE INDEX "MarketplaceListing_status_idx" ON "public"."MarketplaceListing" ("status");
CREATE INDEX "Material_category_idx" ON "public"."Material" ("category");
CREATE INDEX "Material_materialCode_idx" ON "public"."Material" ("materialCode");
CREATE UNIQUE INDEX "Material_materialCode_key" ON "public"."Material" ("materialCode");
CREATE INDEX "Material_name_idx" ON "public"."Material" ("name");
CREATE INDEX "Material_organizationId_idx" ON "public"."Material" ("organizationId");
CREATE INDEX "Material_status_idx" ON "public"."Material" ("status");
CREATE INDEX "MdmApprovalRequest_entityType_entityId_idx" ON "public"."MdmApprovalRequest" ("entityType", "entityId");
CREATE INDEX "MdmApprovalRequest_organizationId_idx" ON "public"."MdmApprovalRequest" ("organizationId");
CREATE INDEX "MdmApprovalRequest_status_idx" ON "public"."MdmApprovalRequest" ("status");
CREATE UNIQUE INDEX "Membership_organizationId_userId_key" ON "public"."Membership" ("organizationId", "userId");
CREATE INDEX "Membership_userId_idx" ON "public"."Membership" ("userId");
CREATE INDEX "ModelVersion_isActive_idx" ON "public"."ModelVersion" ("isActive");
CREATE INDEX "ModelVersion_name_idx" ON "public"."ModelVersion" ("name");
CREATE UNIQUE INDEX "ModelVersion_name_version_key" ON "public"."ModelVersion" ("name", "version");
CREATE INDEX "ModelVersion_type_idx" ON "public"."ModelVersion" ("type");
CREATE INDEX "Organization_ownerId_idx" ON "public"."Organization" ("ownerId");
CREATE UNIQUE INDEX "Organization_slug_key" ON "public"."Organization" ("slug");
CREATE INDEX "OrganizationDepartment_isActive_idx" ON "public"."OrganizationDepartment" ("isActive");
CREATE INDEX "OrganizationDepartment_organizationId_idx" ON "public"."OrganizationDepartment" ("organizationId");
CREATE INDEX "OrganizationProfile_organizationId_idx" ON "public"."OrganizationProfile" ("organizationId");
CREATE UNIQUE INDEX "OrganizationProfile_organizationId_key" ON "public"."OrganizationProfile" ("organizationId");
CREATE INDEX "OrganizationSeat_organizationId_idx" ON "public"."OrganizationSeat" ("organizationId");
CREATE UNIQUE INDEX "OrganizationSeat_organizationId_seatNumber_key" ON "public"."OrganizationSeat" ("organizationId", "seatNumber");
CREATE INDEX "OrganizationSeat_userId_idx" ON "public"."OrganizationSeat" ("userId");
CREATE INDEX "Payment_billingAccountId_idx" ON "public"."Payment" ("billingAccountId");
CREATE UNIQUE INDEX "Payment_provider_providerPaymentId_key" ON "public"."Payment" ("provider", "providerPaymentId");
CREATE INDEX "Payment_status_idx" ON "public"."Payment" ("status");
CREATE UNIQUE INDEX "PaymentProviderCustomer_providerCustomerId_key" ON "public"."PaymentProviderCustomer" ("providerCustomerId");
CREATE UNIQUE INDEX "PaymentProviderCustomer_provider_providerCustomerId_key" ON "public"."PaymentProviderCustomer" ("provider", "providerCustomerId");
CREATE UNIQUE INDEX "PaymentProviderSubscription_providerSubscriptionId_key" ON "public"."PaymentProviderSubscription" ("providerSubscriptionId");
CREATE UNIQUE INDEX "PaymentProviderSubscription_provider_providerSubscriptionId_key" ON "public"."PaymentProviderSubscription" ("provider", "providerSubscriptionId");
CREATE INDEX "Permission_category_idx" ON "public"."Permission" ("category");
CREATE INDEX "Permission_isActive_idx" ON "public"."Permission" ("isActive");
CREATE UNIQUE INDEX "Permission_key_key" ON "public"."Permission" ("key");
CREATE UNIQUE INDEX "Plan_key_key" ON "public"."Plan" ("key");
CREATE UNIQUE INDEX "PlanEntitlement_planId_entitlementId_key" ON "public"."PlanEntitlement" ("planId", "entitlementId");
CREATE INDEX "PlanPrice_organizationId_idx" ON "public"."PlanPrice" ("organizationId");
CREATE INDEX "PlanPrice_planId_currency_interval_idx" ON "public"."PlanPrice" ("planId", "currency", "interval");
CREATE INDEX "PlanPrice_status_effectiveDate_idx" ON "public"."PlanPrice" ("status", "effectiveDate");
CREATE INDEX "PolygonOverlap_fieldIdA_idx" ON "public"."PolygonOverlap" ("fieldIdA");
CREATE INDEX "PolygonOverlap_fieldIdB_idx" ON "public"."PolygonOverlap" ("fieldIdB");
CREATE INDEX "PolygonOverlap_organizationId_idx" ON "public"."PolygonOverlap" ("organizationId");
CREATE INDEX "PolygonOverlap_severity_idx" ON "public"."PolygonOverlap" ("severity");
CREATE INDEX "PolygonOverlap_status_idx" ON "public"."PolygonOverlap" ("status");
CREATE INDEX "PriceApprovalRequest_planPriceId_idx" ON "public"."PriceApprovalRequest" ("planPriceId");
CREATE UNIQUE INDEX "PriceApprovalRequest_planPriceId_key" ON "public"."PriceApprovalRequest" ("planPriceId");
CREATE INDEX "PriceApprovalRequest_status_idx" ON "public"."PriceApprovalRequest" ("status");
CREATE INDEX "PriceApprovalRequest_version_idx" ON "public"."PriceApprovalRequest" ("version");
CREATE INDEX "PriceAuditLogEntry_action_idx" ON "public"."PriceAuditLogEntry" ("action");
CREATE INDEX "PriceAuditLogEntry_createdAt_idx" ON "public"."PriceAuditLogEntry" ("createdAt");
CREATE INDEX "PriceAuditLogEntry_planPriceId_idx" ON "public"."PriceAuditLogEntry" ("planPriceId");
CREATE INDEX "PurchaseOrder_organizationId_idx" ON "public"."PurchaseOrder" ("organizationId");
CREATE INDEX "PurchaseOrder_poNumber_idx" ON "public"."PurchaseOrder" ("poNumber");
CREATE UNIQUE INDEX "PurchaseOrder_poNumber_key" ON "public"."PurchaseOrder" ("poNumber");
CREATE INDEX "PurchaseOrder_status_idx" ON "public"."PurchaseOrder" ("status");
CREATE INDEX "PurchaseOrder_supplierId_idx" ON "public"."PurchaseOrder" ("supplierId");
CREATE INDEX "PurchaseOrderItem_inventoryItemId_idx" ON "public"."PurchaseOrderItem" ("inventoryItemId");
CREATE INDEX "PurchaseOrderItem_purchaseOrderId_idx" ON "public"."PurchaseOrderItem" ("purchaseOrderId");
CREATE INDEX "ReconciliationMatch_bankReconciliationId_idx" ON "public"."ReconciliationMatch" ("bankReconciliationId");
CREATE INDEX "ReconciliationMatch_bankTransactionId_idx" ON "public"."ReconciliationMatch" ("bankTransactionId");
CREATE INDEX "ReconciliationMatch_matchStatus_idx" ON "public"."ReconciliationMatch" ("matchStatus");
CREATE INDEX "RolePermission_permissionId_idx" ON "public"."RolePermission" ("permissionId");
CREATE INDEX "RolePermission_role_idx" ON "public"."RolePermission" ("role");
CREATE UNIQUE INDEX "RolePermission_role_permissionId_key" ON "public"."RolePermission" ("role", "permissionId");
CREATE INDEX "SLACalendar_date_idx" ON "public"."SLACalendar" ("date");
CREATE UNIQUE INDEX "SLACalendar_date_key" ON "public"."SLACalendar" ("date");
CREATE INDEX "SLACalendar_isWorkingDay_idx" ON "public"."SLACalendar" ("isWorkingDay");
CREATE INDEX "SLACalendar_organizationId_idx" ON "public"."SLACalendar" ("organizationId");
CREATE INDEX "SLAEvent_eventType_idx" ON "public"."SLAEvent" ("eventType");
CREATE INDEX "SLAEvent_occurredAt_idx" ON "public"."SLAEvent" ("occurredAt");
CREATE INDEX "SLAEvent_organizationId_idx" ON "public"."SLAEvent" ("organizationId");
CREATE INDEX "SLAEvent_ticketId_idx" ON "public"."SLAEvent" ("ticketId");
CREATE INDEX "SLAPolicy_category_idx" ON "public"."SLAPolicy" ("category");
CREATE INDEX "SLAPolicy_isActive_idx" ON "public"."SLAPolicy" ("isActive");
CREATE INDEX "SLAPolicy_organizationId_idx" ON "public"."SLAPolicy" ("organizationId");
CREATE INDEX "SLAPolicy_priority_idx" ON "public"."SLAPolicy" ("priority");
CREATE INDEX "SatelliteImagery_captureDate_idx" ON "public"."SatelliteImagery" ("captureDate");
CREATE INDEX "SatelliteImagery_fieldId_idx" ON "public"."SatelliteImagery" ("fieldId");
CREATE INDEX "SatelliteImagery_source_idx" ON "public"."SatelliteImagery" ("source");
CREATE INDEX "SatelliteImagery_status_idx" ON "public"."SatelliteImagery" ("status");
CREATE INDEX "SoilAnalysis_fieldId_idx" ON "public"."SoilAnalysis" ("fieldId");
CREATE INDEX "SoilAnalysis_sampleDate_idx" ON "public"."SoilAnalysis" ("sampleDate");
CREATE INDEX "SoilAnalysis_status_idx" ON "public"."SoilAnalysis" ("status");
CREATE INDEX "SoilZone_fieldId_idx" ON "public"."SoilZone" ("fieldId");
CREATE INDEX "SoilZone_organizationId_idx" ON "public"."SoilZone" ("organizationId");
CREATE INDEX "SoilZone_soilType_idx" ON "public"."SoilZone" ("soilType");
CREATE INDEX "SpatialChangeDetection_changeType_idx" ON "public"."SpatialChangeDetection" ("changeType");
CREATE INDEX "SpatialChangeDetection_detectionDate_idx" ON "public"."SpatialChangeDetection" ("detectionDate");
CREATE INDEX "SpatialChangeDetection_fieldId_idx" ON "public"."SpatialChangeDetection" ("fieldId");
CREATE INDEX "SpatialChangeDetection_organizationId_idx" ON "public"."SpatialChangeDetection" ("organizationId");
CREATE UNIQUE INDEX "Subscription_organizationId_key" ON "public"."Subscription" ("organizationId");
CREATE UNIQUE INDEX "Subscription_providerSubscriptionId_key" ON "public"."Subscription" ("providerSubscriptionId");
CREATE INDEX "Subscription_status_currentPeriodEnd_idx" ON "public"."Subscription" ("status", "currentPeriodEnd");
CREATE UNIQUE INDEX "Subscription_userId_key" ON "public"."Subscription" ("userId");
CREATE INDEX "SubscriptionAddOn_addOnId_idx" ON "public"."SubscriptionAddOn" ("addOnId");
CREATE INDEX "SubscriptionAddOn_subscriptionId_idx" ON "public"."SubscriptionAddOn" ("subscriptionId");
CREATE INDEX "SubscriptionPlanChange_status_effectiveDate_idx" ON "public"."SubscriptionPlanChange" ("status", "effectiveDate");
CREATE INDEX "SubscriptionPlanChange_subscriptionId_idx" ON "public"."SubscriptionPlanChange" ("subscriptionId");
CREATE INDEX "Supplier_name_idx" ON "public"."Supplier" ("name");
CREATE INDEX "Supplier_organizationId_idx" ON "public"."Supplier" ("organizationId");
CREATE INDEX "Supplier_status_idx" ON "public"."Supplier" ("status");
CREATE INDEX "SupportAIAnalysis_analysisType_idx" ON "public"."SupportAIAnalysis" ("analysisType");
CREATE INDEX "SupportAIAnalysis_createdAt_idx" ON "public"."SupportAIAnalysis" ("createdAt");
CREATE INDEX "SupportAIAnalysis_organizationId_idx" ON "public"."SupportAIAnalysis" ("organizationId");
CREATE INDEX "SupportAIAnalysis_status_idx" ON "public"."SupportAIAnalysis" ("status");
CREATE INDEX "SupportAIAnalysis_ticketId_idx" ON "public"."SupportAIAnalysis" ("ticketId");
CREATE INDEX "SupportTicket_assigneeId_idx" ON "public"."SupportTicket" ("assigneeId");
CREATE INDEX "SupportTicket_organizationId_idx" ON "public"."SupportTicket" ("organizationId");
CREATE INDEX "SupportTicket_priority_idx" ON "public"."SupportTicket" ("priority");
CREATE INDEX "SupportTicket_requesterId_idx" ON "public"."SupportTicket" ("requesterId");
CREATE INDEX "SupportTicket_status_idx" ON "public"."SupportTicket" ("status");
CREATE INDEX "SupportTicket_ticketNumber_idx" ON "public"."SupportTicket" ("ticketNumber");
CREATE UNIQUE INDEX "SupportTicket_ticketNumber_key" ON "public"."SupportTicket" ("ticketNumber");
CREATE INDEX "SupportTicketComment_authorId_idx" ON "public"."SupportTicketComment" ("authorId");
CREATE INDEX "SupportTicketComment_isInternal_idx" ON "public"."SupportTicketComment" ("isInternal");
CREATE INDEX "SupportTicketComment_ticketId_idx" ON "public"."SupportTicketComment" ("ticketId");
CREATE INDEX "TerrainElevation_fieldId_idx" ON "public"."TerrainElevation" ("fieldId");
CREATE INDEX "TerrainElevation_longitude_latitude_idx" ON "public"."TerrainElevation" ("longitude", "latitude");
CREATE INDEX "TerrainElevation_organizationId_idx" ON "public"."TerrainElevation" ("organizationId");
CREATE INDEX "TerrainElevation_source_idx" ON "public"."TerrainElevation" ("source");
CREATE INDEX "TraceabilityBatch_batchCode_idx" ON "public"."TraceabilityBatch" ("batchCode");
CREATE UNIQUE INDEX "TraceabilityBatch_batchCode_key" ON "public"."TraceabilityBatch" ("batchCode");
CREATE INDEX "TraceabilityBatch_cropCycleId_idx" ON "public"."TraceabilityBatch" ("cropCycleId");
CREATE INDEX "TraceabilityBatch_status_idx" ON "public"."TraceabilityBatch" ("status");
CREATE INDEX "TraceabilityEvent_timestamp_idx" ON "public"."TraceabilityEvent" ("timestamp");
CREATE INDEX "TraceabilityEvent_traceabilityBatchId_idx" ON "public"."TraceabilityEvent" ("traceabilityBatchId");
CREATE INDEX "UnitOfMeasure_code_idx" ON "public"."UnitOfMeasure" ("code");
CREATE UNIQUE INDEX "UnitOfMeasure_code_key" ON "public"."UnitOfMeasure" ("code");
CREATE INDEX "UnitOfMeasure_isActive_idx" ON "public"."UnitOfMeasure" ("isActive");
CREATE INDEX "UnitOfMeasure_organizationId_idx" ON "public"."UnitOfMeasure" ("organizationId");
CREATE INDEX "UnitOfMeasure_type_idx" ON "public"."UnitOfMeasure" ("type");
CREATE INDEX "UsageCounter_subscriptionId_metric_idx" ON "public"."UsageCounter" ("subscriptionId", "metric");
CREATE UNIQUE INDEX "UsageCounter_subscriptionId_metric_periodStart_periodEnd_key" ON "public"."UsageCounter" ("subscriptionId", "metric", "periodStart", "periodEnd");
CREATE UNIQUE INDEX "User_email_key" ON "public"."User" ("email");
CREATE UNIQUE INDEX "WebhookEvent_eventId_key" ON "public"."WebhookEvent" ("eventId");
CREATE INDEX "WebhookEvent_processed_idx" ON "public"."WebhookEvent" ("processed");
CREATE INDEX "WebhookEvent_provider_eventId_idx" ON "public"."WebhookEvent" ("provider", "eventId");
CREATE INDEX "WorkOrder_assignedToId_idx" ON "public"."WorkOrder" ("assignedToId");
CREATE INDEX "WorkOrder_fieldId_idx" ON "public"."WorkOrder" ("fieldId");
CREATE INDEX "WorkOrder_organizationId_idx" ON "public"."WorkOrder" ("organizationId");
CREATE INDEX "WorkOrder_status_idx" ON "public"."WorkOrder" ("status");
ALTER TABLE "public"."AIPrediction"
ADD CONSTRAINT "AIPrediction_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AIPrediction"
ADD CONSTRAINT "AIPrediction_cropCycleId_fkey"
FOREIGN KEY ("cropCycleId")
REFERENCES "public"."CropCycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AIPrediction"
ADD CONSTRAINT "AIPrediction_modelVersionId_fkey"
FOREIGN KEY ("modelVersionId")
REFERENCES "public"."ModelVersion" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AccountingPeriod"
ADD CONSTRAINT "AccountingPeriod_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AccountsPayable"
ADD CONSTRAINT "AccountsPayable_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AccountsReceivable"
ADD CONSTRAINT "AccountsReceivable_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AccountsReceivable"
ADD CONSTRAINT "AccountsReceivable_invoiceId_fkey"
FOREIGN KEY ("invoiceId")
REFERENCES "public"."Invoice" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AdministratorAuditLog"
ADD CONSTRAINT "AdministratorAuditLog_actorId_fkey"
FOREIGN KEY ("actorId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AdministratorInvitation"
ADD CONSTRAINT "AdministratorInvitation_invitedBy_fkey"
FOREIGN KEY ("invitedBy")
REFERENCES "public"."User" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."AdministratorInvitation"
ADD CONSTRAINT "AdministratorInvitation_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AdministratorMfa"
ADD CONSTRAINT "AdministratorMfa_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AdministratorSession"
ADD CONSTRAINT "AdministratorSession_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsDimensionCustomer"
ADD CONSTRAINT "AnalyticsDimensionCustomer_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsDimensionCustomer"
ADD CONSTRAINT "AnalyticsDimensionCustomer_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsDimensionCustomer"
ADD CONSTRAINT "AnalyticsDimensionCustomer_customerId_fkey"
FOREIGN KEY ("customerId")
REFERENCES "public"."Customer" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsDimensionOrganization"
ADD CONSTRAINT "AnalyticsDimensionOrganization_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsDimensionSubscriptionPlan"
ADD CONSTRAINT "AnalyticsDimensionSubscriptionPlan_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."Plan" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactAgriculturalActivity"
ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactAgriculturalActivity"
ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactAgriculturalActivity"
ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_farmActivityId_fkey"
FOREIGN KEY ("farmActivityId")
REFERENCES "public"."FarmActivity" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactAgriculturalActivity"
ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_harvestId_fkey"
FOREIGN KEY ("harvestId")
REFERENCES "public"."Harvest" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactAgriculturalActivity"
ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_cropCycleId_fkey"
FOREIGN KEY ("cropCycleId")
REFERENCES "public"."CropCycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactCustomerActivity"
ADD CONSTRAINT "AnalyticsFactCustomerActivity_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactCustomerActivity"
ADD CONSTRAINT "AnalyticsFactCustomerActivity_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactCustomerActivity"
ADD CONSTRAINT "AnalyticsFactCustomerActivity_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactInventoryMovement"
ADD CONSTRAINT "AnalyticsFactInventoryMovement_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactInventoryMovement"
ADD CONSTRAINT "AnalyticsFactInventoryMovement_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactInventoryMovement"
ADD CONSTRAINT "AnalyticsFactInventoryMovement_inventoryItemId_fkey"
FOREIGN KEY ("inventoryItemId")
REFERENCES "public"."InventoryItem" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactInventoryMovement"
ADD CONSTRAINT "AnalyticsFactInventoryMovement_purchaseOrderId_fkey"
FOREIGN KEY ("purchaseOrderId")
REFERENCES "public"."PurchaseOrder" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_invoiceId_fkey"
FOREIGN KEY ("invoiceId")
REFERENCES "public"."Invoice" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactRevenue"
ADD CONSTRAINT "AnalyticsFactRevenue_paymentId_fkey"
FOREIGN KEY ("paymentId")
REFERENCES "public"."Payment" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSubscription"
ADD CONSTRAINT "AnalyticsFactSubscription_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSubscription"
ADD CONSTRAINT "AnalyticsFactSubscription_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSubscription"
ADD CONSTRAINT "AnalyticsFactSubscription_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSubscription"
ADD CONSTRAINT "AnalyticsFactSubscription_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSubscription"
ADD CONSTRAINT "AnalyticsFactSubscription_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."Plan" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSupportEvent"
ADD CONSTRAINT "AnalyticsFactSupportEvent_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSupportEvent"
ADD CONSTRAINT "AnalyticsFactSupportEvent_dateId_fkey"
FOREIGN KEY ("dateId")
REFERENCES "public"."AnalyticsDimensionDate" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsFactSupportEvent"
ADD CONSTRAINT "AnalyticsFactSupportEvent_ticketId_fkey"
FOREIGN KEY ("ticketId")
REFERENCES "public"."SupportTicket" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsSnapshot"
ADD CONSTRAINT "AnalyticsSnapshot_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."AnalyticsSnapshot"
ADD CONSTRAINT "AnalyticsSnapshot_sourceJobId_fkey"
FOREIGN KEY ("sourceJobId")
REFERENCES "public"."AnalyticsRefreshJob" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."ApprovalRequest"
ADD CONSTRAINT "ApprovalRequest_approvalWorkflowId_fkey"
FOREIGN KEY ("approvalWorkflowId")
REFERENCES "public"."ApprovalWorkflow" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ApprovalRequest"
ADD CONSTRAINT "ApprovalRequest_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ApprovalWorkflow"
ADD CONSTRAINT "ApprovalWorkflow_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankAccount"
ADD CONSTRAINT "BankAccount_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankAccount"
ADD CONSTRAINT "BankAccount_bankConnectionId_fkey"
FOREIGN KEY ("bankConnectionId")
REFERENCES "public"."BankConnection" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."BankConnection"
ADD CONSTRAINT "BankConnection_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankReconciliation"
ADD CONSTRAINT "BankReconciliation_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankReconciliation"
ADD CONSTRAINT "BankReconciliation_bankAccountId_fkey"
FOREIGN KEY ("bankAccountId")
REFERENCES "public"."BankAccount" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankStatementImport"
ADD CONSTRAINT "BankStatementImport_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankStatementImport"
ADD CONSTRAINT "BankStatementImport_bankAccountId_fkey"
FOREIGN KEY ("bankAccountId")
REFERENCES "public"."BankAccount" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."BankSyncJob"
ADD CONSTRAINT "BankSyncJob_bankConnectionId_fkey"
FOREIGN KEY ("bankConnectionId")
REFERENCES "public"."BankConnection" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankTransaction"
ADD CONSTRAINT "BankTransaction_bankAccountId_fkey"
FOREIGN KEY ("bankAccountId")
REFERENCES "public"."BankAccount" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankTransaction"
ADD CONSTRAINT "BankTransaction_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BankTransaction"
ADD CONSTRAINT "BankTransaction_reconciliationId_fkey"
FOREIGN KEY ("reconciliationId")
REFERENCES "public"."BankReconciliation" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."BillingAccount"
ADD CONSTRAINT "BillingAccount_ownerId_fkey"
FOREIGN KEY ("ownerId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."BillingAccount"
ADD CONSTRAINT "BillingAccount_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."BillingAddress"
ADD CONSTRAINT "BillingAddress_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BillingAddress"
ADD CONSTRAINT "BillingAddress_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."BillingAddress"
ADD CONSTRAINT "BillingAddress_billingAccountId_fkey"
FOREIGN KEY ("billingAccountId")
REFERENCES "public"."BillingAccount" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."Budget"
ADD CONSTRAINT "Budget_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ChartOfAccount"
ADD CONSTRAINT "ChartOfAccount_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ChartOfAccount"
ADD CONSTRAINT "ChartOfAccount_parentId_fkey"
FOREIGN KEY ("parentId")
REFERENCES "public"."ChartOfAccount" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CropCycle"
ADD CONSTRAINT "CropCycle_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CropCycle"
ADD CONSTRAINT "CropCycle_cropVarietyId_fkey"
FOREIGN KEY ("cropVarietyId")
REFERENCES "public"."CropVariety" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CropCycle"
ADD CONSTRAINT "CropCycle_responsibleUserId_fkey"
FOREIGN KEY ("responsibleUserId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CropVariety"
ADD CONSTRAINT "CropVariety_categoryId_fkey"
FOREIGN KEY ("categoryId")
REFERENCES "public"."CropCategory" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoConversion"
ADD CONSTRAINT "CryptoConversion_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoConversion"
ADD CONSTRAINT "CryptoConversion_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoExchangeConnection"
ADD CONSTRAINT "CryptoExchangeConnection_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoPayment"
ADD CONSTRAINT "CryptoPayment_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoPayment"
ADD CONSTRAINT "CryptoPayment_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoTransaction"
ADD CONSTRAINT "CryptoTransaction_cryptoWalletReferenceId_fkey"
FOREIGN KEY ("cryptoWalletReferenceId")
REFERENCES "public"."CryptoWalletReference" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoTransaction"
ADD CONSTRAINT "CryptoTransaction_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoValuation"
ADD CONSTRAINT "CryptoValuation_cryptoAssetId_fkey"
FOREIGN KEY ("cryptoAssetId")
REFERENCES "public"."CryptoAsset" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoValuation"
ADD CONSTRAINT "CryptoValuation_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoWallet"
ADD CONSTRAINT "CryptoWallet_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoWallet"
ADD CONSTRAINT "CryptoWallet_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoWalletReference"
ADD CONSTRAINT "CryptoWalletReference_cryptoAssetId_fkey"
FOREIGN KEY ("cryptoAssetId")
REFERENCES "public"."CryptoAsset" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CryptoWalletReference"
ADD CONSTRAINT "CryptoWalletReference_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Customer"
ADD CONSTRAINT "Customer_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerActivity"
ADD CONSTRAINT "CustomerActivity_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerActivity"
ADD CONSTRAINT "CustomerActivity_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_supportTicketId_fkey"
FOREIGN KEY ("supportTicketId")
REFERENCES "public"."SupportTicket" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerEngagementEvent"
ADD CONSTRAINT "CustomerEngagementEvent_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerEngagementEvent"
ADD CONSTRAINT "CustomerEngagementEvent_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerFollowUp"
ADD CONSTRAINT "CustomerFollowUp_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerFollowUp"
ADD CONSTRAINT "CustomerFollowUp_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerHealthScore"
ADD CONSTRAINT "CustomerHealthScore_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerHealthScore"
ADD CONSTRAINT "CustomerHealthScore_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerIntelligenceSnapshot"
ADD CONSTRAINT "CustomerIntelligenceSnapshot_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerIntelligenceSnapshot"
ADD CONSTRAINT "CustomerIntelligenceSnapshot_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_customerId_fkey"
FOREIGN KEY ("customerId")
REFERENCES "public"."Customer" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_accountManagerId_fkey"
FOREIGN KEY ("accountManagerId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerNote"
ADD CONSTRAINT "CustomerNote_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerNote"
ADD CONSTRAINT "CustomerNote_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerNotification"
ADD CONSTRAINT "CustomerNotification_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerNotification"
ADD CONSTRAINT "CustomerNotification_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerOnboarding"
ADD CONSTRAINT "CustomerOnboarding_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerOnboarding"
ADD CONSTRAINT "CustomerOnboarding_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerRiskAssessment"
ADD CONSTRAINT "CustomerRiskAssessment_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerRiskAssessment"
ADD CONSTRAINT "CustomerRiskAssessment_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSegment"
ADD CONSTRAINT "CustomerSegment_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSegmentMembership"
ADD CONSTRAINT "CustomerSegmentMembership_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSegmentMembership"
ADD CONSTRAINT "CustomerSegmentMembership_segmentId_fkey"
FOREIGN KEY ("segmentId")
REFERENCES "public"."CustomerSegment" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSegmentMembership"
ADD CONSTRAINT "CustomerSegmentMembership_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessMilestone"
ADD CONSTRAINT "CustomerSuccessMilestone_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."CustomerSuccessPlan" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessPlan"
ADD CONSTRAINT "CustomerSuccessPlan_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessPlan"
ADD CONSTRAINT "CustomerSuccessPlan_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessTask"
ADD CONSTRAINT "CustomerSuccessTask_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessTask"
ADD CONSTRAINT "CustomerSuccessTask_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."CustomerSuccessPlan" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessTask"
ADD CONSTRAINT "CustomerSuccessTask_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."CustomerSuccessTask"
ADD CONSTRAINT "CustomerSuccessTask_assigneeId_fkey"
FOREIGN KEY ("assigneeId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."DigitalTwinSimulation"
ADD CONSTRAINT "DigitalTwinSimulation_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."DigitalTwinSimulation"
ADD CONSTRAINT "DigitalTwinSimulation_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."DigitalTwinSimulation"
ADD CONSTRAINT "DigitalTwinSimulation_farmId_fkey"
FOREIGN KEY ("farmId")
REFERENCES "public"."Farm" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."DrainageZone"
ADD CONSTRAINT "DrainageZone_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."DrainageZone"
ADD CONSTRAINT "DrainageZone_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Equipment"
ADD CONSTRAINT "Equipment_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Expense"
ADD CONSTRAINT "Expense_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Expense"
ADD CONSTRAINT "Expense_expenseCategoryId_fkey"
FOREIGN KEY ("expenseCategoryId")
REFERENCES "public"."ExpenseCategory" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Expense"
ADD CONSTRAINT "Expense_receiptDocumentId_fkey"
FOREIGN KEY ("receiptDocumentId")
REFERENCES "public"."FinancialDocument" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."ExpenseCategory"
ADD CONSTRAINT "ExpenseCategory_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ExpenseCategory"
ADD CONSTRAINT "ExpenseCategory_parentId_fkey"
FOREIGN KEY ("parentId")
REFERENCES "public"."ExpenseCategory" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Farm"
ADD CONSTRAINT "Farm_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Farm"
ADD CONSTRAINT "Farm_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Farm"
ADD CONSTRAINT "Farm_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FarmActivity"
ADD CONSTRAINT "FarmActivity_farmId_fkey"
FOREIGN KEY ("farmId")
REFERENCES "public"."Farm" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FarmActivity"
ADD CONSTRAINT "FarmActivity_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."FarmActivity"
ADD CONSTRAINT "FarmActivity_cropCycleId_fkey"
FOREIGN KEY ("cropCycleId")
REFERENCES "public"."CropCycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."FarmActivity"
ADD CONSTRAINT "FarmActivity_responsibleUserId_fkey"
FOREIGN KEY ("responsibleUserId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FeatureDependency"
ADD CONSTRAINT "FeatureDependency_featureId_fkey"
FOREIGN KEY ("featureId")
REFERENCES "public"."FeatureCatalog" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FeatureDependency"
ADD CONSTRAINT "FeatureDependency_dependsOnId_fkey"
FOREIGN KEY ("dependsOnId")
REFERENCES "public"."FeatureCatalog" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Field"
ADD CONSTRAINT "Field_farmId_fkey"
FOREIGN KEY ("farmId")
REFERENCES "public"."Farm" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Field"
ADD CONSTRAINT "Field_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."FieldHistory"
ADD CONSTRAINT "FieldHistory_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FieldHistory"
ADD CONSTRAINT "FieldHistory_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FinanceAuditEvent"
ADD CONSTRAINT "FinanceAuditEvent_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FinanceEntity"
ADD CONSTRAINT "FinanceEntity_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FinanceRoleAssignment"
ADD CONSTRAINT "FinanceRoleAssignment_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FinanceRoleAssignment"
ADD CONSTRAINT "FinanceRoleAssignment_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."FinancialDocument"
ADD CONSTRAINT "FinancialDocument_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Harvest"
ADD CONSTRAINT "Harvest_farmId_fkey"
FOREIGN KEY ("farmId")
REFERENCES "public"."Farm" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Harvest"
ADD CONSTRAINT "Harvest_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Harvest"
ADD CONSTRAINT "Harvest_cropCycleId_fkey"
FOREIGN KEY ("cropCycleId")
REFERENCES "public"."CropCycle" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Harvest"
ADD CONSTRAINT "Harvest_responsibleUserId_fkey"
FOREIGN KEY ("responsibleUserId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Infrastructure"
ADD CONSTRAINT "Infrastructure_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Infrastructure"
ADD CONSTRAINT "Infrastructure_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Infrastructure"
ADD CONSTRAINT "Infrastructure_farmId_fkey"
FOREIGN KEY ("farmId")
REFERENCES "public"."Farm" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."InventoryItem"
ADD CONSTRAINT "InventoryItem_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."InventoryItem"
ADD CONSTRAINT "InventoryItem_supplierId_fkey"
FOREIGN KEY ("supplierId")
REFERENCES "public"."Supplier" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."InventoryMovement"
ADD CONSTRAINT "InventoryMovement_inventoryItemId_fkey"
FOREIGN KEY ("inventoryItemId")
REFERENCES "public"."InventoryItem" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."InventoryMovement"
ADD CONSTRAINT "InventoryMovement_purchaseOrderId_fkey"
FOREIGN KEY ("purchaseOrderId")
REFERENCES "public"."PurchaseOrder" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Invoice"
ADD CONSTRAINT "Invoice_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Invoice"
ADD CONSTRAINT "Invoice_billingAccountId_fkey"
FOREIGN KEY ("billingAccountId")
REFERENCES "public"."BillingAccount" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."IrrigationZone"
ADD CONSTRAINT "IrrigationZone_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."IrrigationZone"
ADD CONSTRAINT "IrrigationZone_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."JournalEntry"
ADD CONSTRAINT "JournalEntry_financeEntityId_fkey"
FOREIGN KEY ("financeEntityId")
REFERENCES "public"."FinanceEntity" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."JournalEntry"
ADD CONSTRAINT "JournalEntry_reversalOfId_fkey"
FOREIGN KEY ("reversalOfId")
REFERENCES "public"."JournalEntry" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."JournalLine"
ADD CONSTRAINT "JournalLine_journalEntryId_fkey"
FOREIGN KEY ("journalEntryId")
REFERENCES "public"."JournalEntry" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."JournalLine"
ADD CONSTRAINT "JournalLine_chartOfAccountId_fkey"
FOREIGN KEY ("chartOfAccountId")
REFERENCES "public"."ChartOfAccount" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Material"
ADD CONSTRAINT "Material_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Material"
ADD CONSTRAINT "Material_unitOfMeasureId_fkey"
FOREIGN KEY ("unitOfMeasureId")
REFERENCES "public"."UnitOfMeasure" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."MdmApprovalRequest"
ADD CONSTRAINT "MdmApprovalRequest_requestedBy_fkey"
FOREIGN KEY ("requestedBy")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."MdmApprovalRequest"
ADD CONSTRAINT "MdmApprovalRequest_approvedBy_fkey"
FOREIGN KEY ("approvedBy")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Membership"
ADD CONSTRAINT "Membership_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Membership"
ADD CONSTRAINT "Membership_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Organization"
ADD CONSTRAINT "Organization_ownerId_fkey"
FOREIGN KEY ("ownerId")
REFERENCES "public"."User" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."OrganizationDepartment"
ADD CONSTRAINT "OrganizationDepartment_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."OrganizationDepartment"
ADD CONSTRAINT "OrganizationDepartment_headId_fkey"
FOREIGN KEY ("headId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."OrganizationProfile"
ADD CONSTRAINT "OrganizationProfile_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."OrganizationSeat"
ADD CONSTRAINT "OrganizationSeat_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."OrganizationSeat"
ADD CONSTRAINT "OrganizationSeat_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Payment"
ADD CONSTRAINT "Payment_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Payment"
ADD CONSTRAINT "Payment_billingAccountId_fkey"
FOREIGN KEY ("billingAccountId")
REFERENCES "public"."BillingAccount" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."PaymentProviderCustomer"
ADD CONSTRAINT "PaymentProviderCustomer_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PaymentProviderCustomer"
ADD CONSTRAINT "PaymentProviderCustomer_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PaymentProviderCustomer"
ADD CONSTRAINT "PaymentProviderCustomer_billingAccountId_fkey"
FOREIGN KEY ("billingAccountId")
REFERENCES "public"."BillingAccount" ("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
ALTER TABLE "public"."PaymentProviderSubscription"
ADD CONSTRAINT "PaymentProviderSubscription_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."PlanEntitlement"
ADD CONSTRAINT "PlanEntitlement_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."Plan" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PlanEntitlement"
ADD CONSTRAINT "PlanEntitlement_entitlementId_fkey"
FOREIGN KEY ("entitlementId")
REFERENCES "public"."Entitlement" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PlanPrice"
ADD CONSTRAINT "PlanPrice_planId_fkey"
FOREIGN KEY ("planId")
REFERENCES "public"."Plan" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PolygonOverlap"
ADD CONSTRAINT "PolygonOverlap_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PolygonOverlap"
ADD CONSTRAINT "PolygonOverlap_fieldIdA_fkey"
FOREIGN KEY ("fieldIdA")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PolygonOverlap"
ADD CONSTRAINT "PolygonOverlap_fieldIdB_fkey"
FOREIGN KEY ("fieldIdB")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PriceApprovalRequest"
ADD CONSTRAINT "PriceApprovalRequest_requestedBy_fkey"
FOREIGN KEY ("requestedBy")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."PriceApprovalRequest"
ADD CONSTRAINT "PriceApprovalRequest_approvedBy_fkey"
FOREIGN KEY ("approvedBy")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."PurchaseOrder"
ADD CONSTRAINT "PurchaseOrder_supplierId_fkey"
FOREIGN KEY ("supplierId")
REFERENCES "public"."Supplier" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PurchaseOrder"
ADD CONSTRAINT "PurchaseOrder_createdById_fkey"
FOREIGN KEY ("createdById")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."PurchaseOrderItem"
ADD CONSTRAINT "PurchaseOrderItem_purchaseOrderId_fkey"
FOREIGN KEY ("purchaseOrderId")
REFERENCES "public"."PurchaseOrder" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."PurchaseOrderItem"
ADD CONSTRAINT "PurchaseOrderItem_inventoryItemId_fkey"
FOREIGN KEY ("inventoryItemId")
REFERENCES "public"."InventoryItem" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."ReconciliationMatch"
ADD CONSTRAINT "ReconciliationMatch_bankReconciliationId_fkey"
FOREIGN KEY ("bankReconciliationId")
REFERENCES "public"."BankReconciliation" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."ReconciliationMatch"
ADD CONSTRAINT "ReconciliationMatch_bankTransactionId_fkey"
FOREIGN KEY ("bankTransactionId")
REFERENCES "public"."BankTransaction" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."ReconciliationMatch"
ADD CONSTRAINT "ReconciliationMatch_journalEntryId_fkey"
FOREIGN KEY ("journalEntryId")
REFERENCES "public"."JournalEntry" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."ReconciliationMatch"
ADD CONSTRAINT "ReconciliationMatch_invoiceId_fkey"
FOREIGN KEY ("invoiceId")
REFERENCES "public"."Invoice" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."RolePermission"
ADD CONSTRAINT "RolePermission_permissionId_fkey"
FOREIGN KEY ("permissionId")
REFERENCES "public"."Permission" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SLACalendar"
ADD CONSTRAINT "SLACalendar_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SLAEvent"
ADD CONSTRAINT "SLAEvent_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SLAEvent"
ADD CONSTRAINT "SLAEvent_ticketId_fkey"
FOREIGN KEY ("ticketId")
REFERENCES "public"."SupportTicket" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SLAEvent"
ADD CONSTRAINT "SLAEvent_policyId_fkey"
FOREIGN KEY ("policyId")
REFERENCES "public"."SLAPolicy" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."SLAEvent"
ADD CONSTRAINT "SLAEvent_escalatedToId_fkey"
FOREIGN KEY ("escalatedToId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."SLAPolicy"
ADD CONSTRAINT "SLAPolicy_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SatelliteImagery"
ADD CONSTRAINT "SatelliteImagery_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SoilAnalysis"
ADD CONSTRAINT "SoilAnalysis_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SoilZone"
ADD CONSTRAINT "SoilZone_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SoilZone"
ADD CONSTRAINT "SoilZone_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SpatialChangeDetection"
ADD CONSTRAINT "SpatialChangeDetection_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SpatialChangeDetection"
ADD CONSTRAINT "SpatialChangeDetection_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Subscription"
ADD CONSTRAINT "Subscription_billingAccountId_fkey"
FOREIGN KEY ("billingAccountId")
REFERENCES "public"."BillingAccount" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."Subscription"
ADD CONSTRAINT "Subscription_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."Subscription"
ADD CONSTRAINT "Subscription_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SubscriptionAddOn"
ADD CONSTRAINT "SubscriptionAddOn_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SubscriptionItem"
ADD CONSTRAINT "SubscriptionItem_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SubscriptionPlanChange"
ADD CONSTRAINT "SubscriptionPlanChange_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportAIAnalysis"
ADD CONSTRAINT "SupportAIAnalysis_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportAIAnalysis"
ADD CONSTRAINT "SupportAIAnalysis_ticketId_fkey"
FOREIGN KEY ("ticketId")
REFERENCES "public"."SupportTicket" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId")
REFERENCES "public"."CustomerLifecycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_requesterId_fkey"
FOREIGN KEY ("requesterId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_assigneeId_fkey"
FOREIGN KEY ("assigneeId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicketComment"
ADD CONSTRAINT "SupportTicketComment_ticketId_fkey"
FOREIGN KEY ("ticketId")
REFERENCES "public"."SupportTicket" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."SupportTicketComment"
ADD CONSTRAINT "SupportTicketComment_authorId_fkey"
FOREIGN KEY ("authorId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."TerrainElevation"
ADD CONSTRAINT "TerrainElevation_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."TerrainElevation"
ADD CONSTRAINT "TerrainElevation_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."TraceabilityBatch"
ADD CONSTRAINT "TraceabilityBatch_cropCycleId_fkey"
FOREIGN KEY ("cropCycleId")
REFERENCES "public"."CropCycle" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."TraceabilityEvent"
ADD CONSTRAINT "TraceabilityEvent_traceabilityBatchId_fkey"
FOREIGN KEY ("traceabilityBatchId")
REFERENCES "public"."TraceabilityBatch" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."UnitOfMeasure"
ADD CONSTRAINT "UnitOfMeasure_organizationId_fkey"
FOREIGN KEY ("organizationId")
REFERENCES "public"."Organization" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."UsageCounter"
ADD CONSTRAINT "UsageCounter_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId")
REFERENCES "public"."Subscription" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
ALTER TABLE "public"."WorkOrder"
ADD CONSTRAINT "WorkOrder_fieldId_fkey"
FOREIGN KEY ("fieldId")
REFERENCES "public"."Field" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
ALTER TABLE "public"."WorkOrder"
ADD CONSTRAINT "WorkOrder_assignedToId_fkey"
FOREIGN KEY ("assignedToId")
REFERENCES "public"."User" ("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
COMMIT;
