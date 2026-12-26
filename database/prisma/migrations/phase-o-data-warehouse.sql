-- Phase O: Enterprise Business Intelligence & Predictive Analytics
-- Data Warehouse Migration Script
-- Creates missing Phase N tables and all Phase O analytical tables

-- ============================================================================
-- Phase N tables that may be missing (additive, IF NOT EXISTS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."CustomerSegment" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "name" text NOT NULL,
    "description" text,
    "segmentType" text NOT NULL DEFAULT 'DYNAMIC',
    "rules" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "isActive" boolean NOT NULL DEFAULT true,
    "createdBy" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "CustomerSegment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerSegment_organizationId_idx" ON "public"."CustomerSegment"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerSegment_isActive_idx" ON "public"."CustomerSegment"("isActive");
CREATE INDEX IF NOT EXISTS "CustomerSegment_segmentType_idx" ON "public"."CustomerSegment"("segmentType");

CREATE TABLE IF NOT EXISTS "public"."CustomerSegmentMembership" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "segmentId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "matchedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerSegmentMembership_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CustomerSegmentMembership_segmentId_customerLifecycleId_key" ON "public"."CustomerSegmentMembership"("segmentId", "customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerSegmentMembership_organizationId_idx" ON "public"."CustomerSegmentMembership"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerSegmentMembership_segmentId_idx" ON "public"."CustomerSegmentMembership"("segmentId");
CREATE INDEX IF NOT EXISTS "CustomerSegmentMembership_customerLifecycleId_idx" ON "public"."CustomerSegmentMembership"("customerLifecycleId");

CREATE TABLE IF NOT EXISTS "public"."CustomerIntelligenceSnapshot" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "intelligenceType" text NOT NULL,
    "level" text NOT NULL,
    "score" integer NOT NULL,
    "confidence" integer,
    "factors" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "modelVersion" text,
    "calculatedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calculatedBy" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerIntelligenceSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerIntelligenceSnapshot_organizationId_idx" ON "public"."CustomerIntelligenceSnapshot"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerIntelligenceSnapshot_customerLifecycleId_idx" ON "public"."CustomerIntelligenceSnapshot"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerIntelligenceSnapshot_intelligenceType_idx" ON "public"."CustomerIntelligenceSnapshot"("intelligenceType");
CREATE INDEX IF NOT EXISTS "CustomerIntelligenceSnapshot_level_idx" ON "public"."CustomerIntelligenceSnapshot"("level");
CREATE INDEX IF NOT EXISTS "CustomerIntelligenceSnapshot_calculatedAt_idx" ON "public"."CustomerIntelligenceSnapshot"("calculatedAt");

CREATE TABLE IF NOT EXISTS "public"."CustomerRiskAssessment" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "riskType" text NOT NULL,
    "riskLevel" text NOT NULL,
    "riskScore" integer NOT NULL,
    "factors" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "recommendedActions" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "assessedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedBy" text,
    "reviewedAt" timestamp(3),
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerRiskAssessment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerRiskAssessment_organizationId_idx" ON "public"."CustomerRiskAssessment"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerRiskAssessment_customerLifecycleId_idx" ON "public"."CustomerRiskAssessment"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerRiskAssessment_riskType_idx" ON "public"."CustomerRiskAssessment"("riskType");
CREATE INDEX IF NOT EXISTS "CustomerRiskAssessment_riskLevel_idx" ON "public"."CustomerRiskAssessment"("riskLevel");
CREATE INDEX IF NOT EXISTS "CustomerRiskAssessment_assessedAt_idx" ON "public"."CustomerRiskAssessment"("assessedAt");

CREATE TABLE IF NOT EXISTS "public"."CustomerSuccessPlan" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "status" text NOT NULL DEFAULT 'DRAFT',
    "startDate" timestamp(3) NOT NULL,
    "targetDate" timestamp(3),
    "completedAt" timestamp(3),
    "createdBy" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "CustomerSuccessPlan_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerSuccessPlan_organizationId_idx" ON "public"."CustomerSuccessPlan"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessPlan_customerLifecycleId_idx" ON "public"."CustomerSuccessPlan"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessPlan_status_idx" ON "public"."CustomerSuccessPlan"("status");

CREATE TABLE IF NOT EXISTS "public"."CustomerSuccessMilestone" (
    "id" text NOT NULL,
    "planId" text NOT NULL,
    "title" text NOT NULL,
    "description" text,
    "dueDate" timestamp(3),
    "completedAt" timestamp(3),
    "status" text NOT NULL DEFAULT 'PENDING',
    "sortOrder" integer NOT NULL DEFAULT 0,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "CustomerSuccessMilestone_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerSuccessMilestone_planId_idx" ON "public"."CustomerSuccessMilestone"("planId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessMilestone_status_idx" ON "public"."CustomerSuccessMilestone"("status");

CREATE TABLE IF NOT EXISTS "public"."CustomerSuccessTask" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "planId" text,
    "customerLifecycleId" text,
    "title" text NOT NULL,
    "description" text,
    "taskType" text NOT NULL,
    "status" text NOT NULL DEFAULT 'PENDING',
    "priority" text NOT NULL DEFAULT 'MEDIUM',
    "assigneeId" text,
    "dueDate" timestamp(3),
    "completedAt" timestamp(3),
    "completedBy" text,
    "createdBy" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "CustomerSuccessTask_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_organizationId_idx" ON "public"."CustomerSuccessTask"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_planId_idx" ON "public"."CustomerSuccessTask"("planId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_customerLifecycleId_idx" ON "public"."CustomerSuccessTask"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_status_idx" ON "public"."CustomerSuccessTask"("status");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_priority_idx" ON "public"."CustomerSuccessTask"("priority");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_assigneeId_idx" ON "public"."CustomerSuccessTask"("assigneeId");
CREATE INDEX IF NOT EXISTS "CustomerSuccessTask_dueDate_idx" ON "public"."CustomerSuccessTask"("dueDate");

CREATE TABLE IF NOT EXISTS "public"."CustomerEngagementEvent" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "eventType" text NOT NULL,
    "eventData" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "occurredAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerEngagementEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerEngagementEvent_organizationId_idx" ON "public"."CustomerEngagementEvent"("organizationId");
CREATE INDEX IF NOT EXISTS "CustomerEngagementEvent_customerLifecycleId_idx" ON "public"."CustomerEngagementEvent"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "CustomerEngagementEvent_eventType_idx" ON "public"."CustomerEngagementEvent"("eventType");
CREATE INDEX IF NOT EXISTS "CustomerEngagementEvent_occurredAt_idx" ON "public"."CustomerEngagementEvent"("occurredAt");

-- Add foreign keys for Phase N tables (only if they don't already exist)
-- We use DO blocks to avoid errors if constraints already exist

-- ============================================================================
-- Phase O: Analytical Dimensions
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionDate" (
    "id" text NOT NULL,
    "date" timestamp(3) NOT NULL,
    "year" integer NOT NULL,
    "quarter" integer NOT NULL,
    "month" integer NOT NULL,
    "week" integer NOT NULL,
    "day" integer NOT NULL,
    "dayOfWeek" integer NOT NULL,
    "dayOfYear" integer NOT NULL,
    "isWeekend" boolean NOT NULL DEFAULT false,
    "isHoliday" boolean NOT NULL DEFAULT false,
    "periodStart" timestamp(3) NOT NULL,
    "periodEnd" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsDimensionDate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDimensionDate_date_key" ON "public"."AnalyticsDimensionDate"("date");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionDate_year_quarter_idx" ON "public"."AnalyticsDimensionDate"("year", "quarter");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionDate_year_month_idx" ON "public"."AnalyticsDimensionDate"("year", "month");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionOrganization" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "name" text NOT NULL,
    "slug" text,
    "businessType" text,
    "industry" text,
    "country" text,
    "city" text,
    "state" text,
    "customerCount" integer NOT NULL DEFAULT 0,
    "activeSubscription" boolean NOT NULL DEFAULT false,
    "totalRevenueMinor" integer NOT NULL DEFAULT 0,
    "currency" text NOT NULL DEFAULT 'IDR',
    "lastSyncedAt" timestamp(3),
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsDimensionOrganization_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDimensionOrganization_organizationId_key" ON "public"."AnalyticsDimensionOrganization"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionOrganization_country_idx" ON "public"."AnalyticsDimensionOrganization"("country");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionOrganization_industry_idx" ON "public"."AnalyticsDimensionOrganization"("industry");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionCustomer" (
    "id" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "organizationId" text NOT NULL,
    "customerId" text,
    "name" text,
    "stage" text,
    "classification" text,
    "healthScore" integer,
    "churnRiskScore" integer,
    "engagementScore" integer,
    "totalRevenueMinor" integer NOT NULL DEFAULT 0,
    "currency" text NOT NULL DEFAULT 'IDR',
    "lastActivityAt" timestamp(3),
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsDimensionCustomer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDimensionCustomer_customerLifecycleId_key" ON "public"."AnalyticsDimensionCustomer"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionCustomer_organizationId_idx" ON "public"."AnalyticsDimensionCustomer"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionCustomer_stage_idx" ON "public"."AnalyticsDimensionCustomer"("stage");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionCustomer_classification_idx" ON "public"."AnalyticsDimensionCustomer"("classification");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionSubscriptionPlan" (
    "id" text NOT NULL,
    "planId" text NOT NULL,
    "key" text,
    "name" text,
    "billingUnit" text,
    "currency" text NOT NULL DEFAULT 'IDR',
    "interval" text,
    "amountMinor" integer NOT NULL DEFAULT 0,
    "activeSubscriptionCount" integer NOT NULL DEFAULT 0,
    "totalMrrMinor" integer NOT NULL DEFAULT 0,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsDimensionSubscriptionPlan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDimensionSubscriptionPlan_planId_key" ON "public"."AnalyticsDimensionSubscriptionPlan"("planId");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionSubscriptionPlan_currency_idx" ON "public"."AnalyticsDimensionSubscriptionPlan"("currency");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionCurrency" (
    "id" text NOT NULL,
    "code" text NOT NULL,
    "name" text,
    "symbol" text,
    "minorUnits" integer NOT NULL DEFAULT 2,
    "isBase" boolean NOT NULL DEFAULT false,
    "isActive" boolean NOT NULL DEFAULT true,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsDimensionCurrency_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDimensionCurrency_code_key" ON "public"."AnalyticsDimensionCurrency"("code");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionCurrency_isBase_idx" ON "public"."AnalyticsDimensionCurrency"("isBase");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionCurrency_isActive_idx" ON "public"."AnalyticsDimensionCurrency"("isActive");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDimensionGeography" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "country" text,
    "state" text,
    "city" text,
    "postalCode" text,
    "latitude" decimal(10,7),
    "longitude" decimal(10,7),
    "customerCount" integer NOT NULL DEFAULT 0,
    "totalRevenueMinor" integer NOT NULL DEFAULT 0,
    "currency" text NOT NULL DEFAULT 'IDR',
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsDimensionGeography_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AnalyticsDimensionGeography_organizationId_idx" ON "public"."AnalyticsDimensionGeography"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionGeography_country_idx" ON "public"."AnalyticsDimensionGeography"("country");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionGeography_state_idx" ON "public"."AnalyticsDimensionGeography"("state");
CREATE INDEX IF NOT EXISTS "AnalyticsDimensionGeography_city_idx" ON "public"."AnalyticsDimensionGeography"("city");

-- ============================================================================
-- Phase O: Analytical Fact Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactRevenue" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "customerLifecycleId" text,
    "subscriptionId" text,
    "invoiceId" text,
    "paymentId" text,
    "currency" text NOT NULL,
    "amountMinor" integer NOT NULL,
    "taxAmountMinor" integer NOT NULL DEFAULT 0,
    "factType" text NOT NULL,
    "sourceRecordType" text NOT NULL,
    "sourceRecordId" text NOT NULL,
    "occurredAt" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactRevenue_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactRevenue_sourceRecordType_sourceRecordId_key" ON "public"."AnalyticsFactRevenue"("sourceRecordType", "sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_organizationId_idx" ON "public"."AnalyticsFactRevenue"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_dateId_idx" ON "public"."AnalyticsFactRevenue"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_customerLifecycleId_idx" ON "public"."AnalyticsFactRevenue"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_subscriptionId_idx" ON "public"."AnalyticsFactRevenue"("subscriptionId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_invoiceId_idx" ON "public"."AnalyticsFactRevenue"("invoiceId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_paymentId_idx" ON "public"."AnalyticsFactRevenue"("paymentId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_currency_idx" ON "public"."AnalyticsFactRevenue"("currency");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_factType_idx" ON "public"."AnalyticsFactRevenue"("factType");
CREATE INDEX IF NOT EXISTS "AnalyticsFactRevenue_occurredAt_idx" ON "public"."AnalyticsFactRevenue"("occurredAt");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactSubscription" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "subscriptionId" text NOT NULL,
    "customerLifecycleId" text,
    "planId" text,
    "currency" text NOT NULL,
    "amountMinor" integer NOT NULL,
    "eventType" text NOT NULL,
    "status" text NOT NULL,
    "seats" integer NOT NULL DEFAULT 1,
    "sourceRecordId" text NOT NULL,
    "occurredAt" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactSubscription_subscriptionId_eventType_occurredAt_key" ON "public"."AnalyticsFactSubscription"("subscriptionId", "eventType", "occurredAt");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_organizationId_idx" ON "public"."AnalyticsFactSubscription"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_dateId_idx" ON "public"."AnalyticsFactSubscription"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_subscriptionId_idx" ON "public"."AnalyticsFactSubscription"("subscriptionId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_customerLifecycleId_idx" ON "public"."AnalyticsFactSubscription"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_planId_idx" ON "public"."AnalyticsFactSubscription"("planId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_currency_idx" ON "public"."AnalyticsFactSubscription"("currency");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_eventType_idx" ON "public"."AnalyticsFactSubscription"("eventType");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_status_idx" ON "public"."AnalyticsFactSubscription"("status");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_sourceRecordId_idx" ON "public"."AnalyticsFactSubscription"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSubscription_occurredAt_idx" ON "public"."AnalyticsFactSubscription"("occurredAt");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactCustomerActivity" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "customerLifecycleId" text NOT NULL,
    "activityType" text NOT NULL,
    "activityDate" timestamp(3) NOT NULL,
    "sourceRecordId" text NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactCustomerActivity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_sourceRecordId_key" ON "public"."AnalyticsFactCustomerActivity"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_organizationId_idx" ON "public"."AnalyticsFactCustomerActivity"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_dateId_idx" ON "public"."AnalyticsFactCustomerActivity"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_customerLifecycleId_idx" ON "public"."AnalyticsFactCustomerActivity"("customerLifecycleId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_activityType_idx" ON "public"."AnalyticsFactCustomerActivity"("activityType");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_activityDate_idx" ON "public"."AnalyticsFactCustomerActivity"("activityDate");
CREATE INDEX IF NOT EXISTS "AnalyticsFactCustomerActivity_sourceRecordId_idx" ON "public"."AnalyticsFactCustomerActivity"("sourceRecordId");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactSupportEvent" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "ticketId" text NOT NULL,
    "eventType" text NOT NULL,
    "priority" text,
    "category" text,
    "minutesElapsed" integer,
    "isBreach" boolean NOT NULL DEFAULT false,
    "sourceRecordId" text NOT NULL,
    "occurredAt" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactSupportEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_sourceRecordId_key" ON "public"."AnalyticsFactSupportEvent"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_organizationId_idx" ON "public"."AnalyticsFactSupportEvent"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_dateId_idx" ON "public"."AnalyticsFactSupportEvent"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_ticketId_idx" ON "public"."AnalyticsFactSupportEvent"("ticketId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_eventType_idx" ON "public"."AnalyticsFactSupportEvent"("eventType");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_priority_idx" ON "public"."AnalyticsFactSupportEvent"("priority");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_isBreach_idx" ON "public"."AnalyticsFactSupportEvent"("isBreach");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_sourceRecordId_idx" ON "public"."AnalyticsFactSupportEvent"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactSupportEvent_occurredAt_idx" ON "public"."AnalyticsFactSupportEvent"("occurredAt");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactInventoryMovement" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "inventoryItemId" text NOT NULL,
    "movementType" text NOT NULL,
    "quantity" decimal(12,4) NOT NULL,
    "unitCost" decimal(12,4),
    "totalCost" decimal(12,4),
    "currency" text NOT NULL DEFAULT 'IDR',
    "purchaseOrderId" text,
    "sourceRecordId" text NOT NULL,
    "occurredAt" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactInventoryMovement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_sourceRecordId_key" ON "public"."AnalyticsFactInventoryMovement"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_organizationId_idx" ON "public"."AnalyticsFactInventoryMovement"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_dateId_idx" ON "public"."AnalyticsFactInventoryMovement"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_inventoryItemId_idx" ON "public"."AnalyticsFactInventoryMovement"("inventoryItemId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_movementType_idx" ON "public"."AnalyticsFactInventoryMovement"("movementType");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_sourceRecordId_idx" ON "public"."AnalyticsFactInventoryMovement"("sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactInventoryMovement_occurredAt_idx" ON "public"."AnalyticsFactInventoryMovement"("occurredAt");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsFactAgriculturalActivity" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "dateId" text NOT NULL,
    "farmActivityId" text,
    "harvestId" text,
    "cropCycleId" text,
    "activityCategory" text,
    "harvestQuantity" decimal(12,4),
    "unit" text,
    "laborHours" decimal(6,2),
    "laborCost" decimal(12,2),
    "currency" text NOT NULL DEFAULT 'IDR',
    "sourceRecordType" text NOT NULL,
    "sourceRecordId" text NOT NULL,
    "occurredAt" timestamp(3) NOT NULL,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsFactAgriculturalActivity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_sourceRecordType_sourceRecordId_key" ON "public"."AnalyticsFactAgriculturalActivity"("sourceRecordType", "sourceRecordId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_organizationId_idx" ON "public"."AnalyticsFactAgriculturalActivity"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_dateId_idx" ON "public"."AnalyticsFactAgriculturalActivity"("dateId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_farmActivityId_idx" ON "public"."AnalyticsFactAgriculturalActivity"("farmActivityId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_harvestId_idx" ON "public"."AnalyticsFactAgriculturalActivity"("harvestId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_cropCycleId_idx" ON "public"."AnalyticsFactAgriculturalActivity"("cropCycleId");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_activityCategory_idx" ON "public"."AnalyticsFactAgriculturalActivity"("activityCategory");
CREATE INDEX IF NOT EXISTS "AnalyticsFactAgriculturalActivity_occurredAt_idx" ON "public"."AnalyticsFactAgriculturalActivity"("occurredAt");

-- ============================================================================
-- Phase O: Ingestion & Quality Tracking
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."AnalyticsRefreshJob" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "jobType" text NOT NULL,
    "status" text NOT NULL DEFAULT 'PENDING',
    "startedAt" timestamp(3),
    "completedAt" timestamp(3),
    "recordsProcessed" integer NOT NULL DEFAULT 0,
    "recordsInserted" integer NOT NULL DEFAULT 0,
    "recordsUpdated" integer NOT NULL DEFAULT 0,
    "errorCount" integer NOT NULL DEFAULT 0,
    "errorMessage" text,
    "errorDetails" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "sourceModule" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsRefreshJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AnalyticsRefreshJob_organizationId_idx" ON "public"."AnalyticsRefreshJob"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsRefreshJob_jobType_idx" ON "public"."AnalyticsRefreshJob"("jobType");
CREATE INDEX IF NOT EXISTS "AnalyticsRefreshJob_status_idx" ON "public"."AnalyticsRefreshJob"("status");
CREATE INDEX IF NOT EXISTS "AnalyticsRefreshJob_createdAt_idx" ON "public"."AnalyticsRefreshJob"("createdAt");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsDataQualityCheck" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "checkName" text NOT NULL,
    "entityType" text NOT NULL,
    "checkType" text NOT NULL,
    "status" text NOT NULL DEFAULT 'PASS',
    "checkedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordCount" integer NOT NULL DEFAULT 0,
    "issueCount" integer NOT NULL DEFAULT 0,
    "details" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalyticsDataQualityCheck_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AnalyticsDataQualityCheck_organizationId_idx" ON "public"."AnalyticsDataQualityCheck"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsDataQualityCheck_entityType_idx" ON "public"."AnalyticsDataQualityCheck"("entityType");
CREATE INDEX IF NOT EXISTS "AnalyticsDataQualityCheck_checkType_idx" ON "public"."AnalyticsDataQualityCheck"("checkType");
CREATE INDEX IF NOT EXISTS "AnalyticsDataQualityCheck_status_idx" ON "public"."AnalyticsDataQualityCheck"("status");
CREATE INDEX IF NOT EXISTS "AnalyticsDataQualityCheck_checkedAt_idx" ON "public"."AnalyticsDataQualityCheck"("checkedAt");

-- ============================================================================
-- Phase O: KPI & Reporting
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."AnalyticsMetricDefinition" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "key" text NOT NULL,
    "name" text NOT NULL,
    "description" text,
    "formula" text NOT NULL,
    "aggregation" text NOT NULL,
    "unit" text NOT NULL,
    "currency" text NOT NULL DEFAULT 'IDR',
    "sourceEntity" text NOT NULL,
    "sourceField" text,
    "filters" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "category" text NOT NULL,
    "isActive" boolean NOT NULL DEFAULT true,
    "createdBy" text,
    "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp(3) NOT NULL,
    CONSTRAINT "AnalyticsMetricDefinition_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsMetricDefinition_key_key" ON "public"."AnalyticsMetricDefinition"("key");
CREATE INDEX IF NOT EXISTS "AnalyticsMetricDefinition_organizationId_idx" ON "public"."AnalyticsMetricDefinition"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsMetricDefinition_category_idx" ON "public"."AnalyticsMetricDefinition"("category");
CREATE INDEX IF NOT EXISTS "AnalyticsMetricDefinition_isActive_idx" ON "public"."AnalyticsMetricDefinition"("isActive");

CREATE TABLE IF NOT EXISTS "public"."AnalyticsSnapshot" (
    "id" text NOT NULL,
    "organizationId" text NOT NULL,
    "metricKey" text NOT NULL,
    "metricName" text,
    "category" text NOT NULL,
    "granularity" text NOT NULL,
    "periodStart" timestamp(3) NOT NULL,
    "periodEnd" timestamp(3) NOT NULL,
    "value" decimal(36,18) NOT NULL,
    "currency" text NOT NULL DEFAULT 'IDR',
    "previousValue" decimal(36,18),
    "changePercent" decimal(12,4),
    "dataQualityStatus" text NOT NULL DEFAULT 'PASS',
    "dataFreshnessMinutes" integer,
    "calculatedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calculatedBy" text,
    "sourceJobId" text,
    CONSTRAINT "AnalyticsSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsSnapshot_organizationId_metricKey_granularity_periodStart_key" ON "public"."AnalyticsSnapshot"("organizationId", "metricKey", "granularity", "periodStart");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_organizationId_idx" ON "public"."AnalyticsSnapshot"("organizationId");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_metricKey_idx" ON "public"."AnalyticsSnapshot"("metricKey");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_category_idx" ON "public"."AnalyticsSnapshot"("category");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_granularity_idx" ON "public"."AnalyticsSnapshot"("granularity");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_periodStart_periodEnd_idx" ON "public"."AnalyticsSnapshot"("periodStart", "periodEnd");
CREATE INDEX IF NOT EXISTS "AnalyticsSnapshot_calculatedAt_idx" ON "public"."AnalyticsSnapshot"("calculatedAt");

-- ============================================================================
-- Foreign Keys (additive, using DO blocks to avoid duplicates)
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSegment_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerSegment" ADD CONSTRAINT "CustomerSegment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSegmentMembership_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerSegmentMembership" ADD CONSTRAINT "CustomerSegmentMembership_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSegmentMembership_segmentId_fkey') THEN
        ALTER TABLE "public"."CustomerSegmentMembership" ADD CONSTRAINT "CustomerSegmentMembership_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "public"."CustomerSegment"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSegmentMembership_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerSegmentMembership" ADD CONSTRAINT "CustomerSegmentMembership_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerIntelligenceSnapshot_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerIntelligenceSnapshot" ADD CONSTRAINT "CustomerIntelligenceSnapshot_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerIntelligenceSnapshot_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerIntelligenceSnapshot" ADD CONSTRAINT "CustomerIntelligenceSnapshot_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerRiskAssessment_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerRiskAssessment" ADD CONSTRAINT "CustomerRiskAssessment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerRiskAssessment_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerRiskAssessment" ADD CONSTRAINT "CustomerRiskAssessment_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessPlan_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessPlan" ADD CONSTRAINT "CustomerSuccessPlan_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessPlan_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessPlan" ADD CONSTRAINT "CustomerSuccessPlan_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessMilestone_planId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessMilestone" ADD CONSTRAINT "CustomerSuccessMilestone_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."CustomerSuccessPlan"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessTask_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessTask" ADD CONSTRAINT "CustomerSuccessTask_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessTask_planId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessTask" ADD CONSTRAINT "CustomerSuccessTask_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."CustomerSuccessPlan"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessTask_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessTask" ADD CONSTRAINT "CustomerSuccessTask_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerSuccessTask_assigneeId_fkey') THEN
        ALTER TABLE "public"."CustomerSuccessTask" ADD CONSTRAINT "CustomerSuccessTask_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "public"."User"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerEngagementEvent_organizationId_fkey') THEN
        ALTER TABLE "public"."CustomerEngagementEvent" ADD CONSTRAINT "CustomerEngagementEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerEngagementEvent_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."CustomerEngagementEvent" ADD CONSTRAINT "CustomerEngagementEvent_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

-- Phase O foreign keys
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionOrganization_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionOrganization" ADD CONSTRAINT "AnalyticsDimensionOrganization_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionCustomer_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionCustomer" ADD CONSTRAINT "AnalyticsDimensionCustomer_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionCustomer_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionCustomer" ADD CONSTRAINT "AnalyticsDimensionCustomer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionCustomer_customerId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionCustomer" ADD CONSTRAINT "AnalyticsDimensionCustomer_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "public"."Customer"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionSubscriptionPlan_planId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionSubscriptionPlan" ADD CONSTRAINT "AnalyticsDimensionSubscriptionPlan_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."Plan"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDimensionGeography_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDimensionGeography" ADD CONSTRAINT "AnalyticsDimensionGeography_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_subscriptionId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "public"."Subscription"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_invoiceId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "public"."Invoice"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactRevenue_paymentId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactRevenue" ADD CONSTRAINT "AnalyticsFactRevenue_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "public"."Payment"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSubscription_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSubscription" ADD CONSTRAINT "AnalyticsFactSubscription_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSubscription_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSubscription" ADD CONSTRAINT "AnalyticsFactSubscription_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSubscription_subscriptionId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSubscription" ADD CONSTRAINT "AnalyticsFactSubscription_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "public"."Subscription"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSubscription_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSubscription" ADD CONSTRAINT "AnalyticsFactSubscription_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSubscription_planId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSubscription" ADD CONSTRAINT "AnalyticsFactSubscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "public"."Plan"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactCustomerActivity_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactCustomerActivity" ADD CONSTRAINT "AnalyticsFactCustomerActivity_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactCustomerActivity_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactCustomerActivity" ADD CONSTRAINT "AnalyticsFactCustomerActivity_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactCustomerActivity_customerLifecycleId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactCustomerActivity" ADD CONSTRAINT "AnalyticsFactCustomerActivity_customerLifecycleId_fkey" FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSupportEvent_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSupportEvent" ADD CONSTRAINT "AnalyticsFactSupportEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSupportEvent_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSupportEvent" ADD CONSTRAINT "AnalyticsFactSupportEvent_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactSupportEvent_ticketId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactSupportEvent" ADD CONSTRAINT "AnalyticsFactSupportEvent_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "public"."SupportTicket"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactInventoryMovement_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactInventoryMovement" ADD CONSTRAINT "AnalyticsFactInventoryMovement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactInventoryMovement_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactInventoryMovement" ADD CONSTRAINT "AnalyticsFactInventoryMovement_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactInventoryMovement_inventoryItemId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactInventoryMovement" ADD CONSTRAINT "AnalyticsFactInventoryMovement_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "public"."InventoryItem"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactInventoryMovement_purchaseOrderId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactInventoryMovement" ADD CONSTRAINT "AnalyticsFactInventoryMovement_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "public"."PurchaseOrder"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactAgriculturalActivity_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactAgriculturalActivity" ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactAgriculturalActivity_dateId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactAgriculturalActivity" ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_dateId_fkey" FOREIGN KEY ("dateId") REFERENCES "public"."AnalyticsDimensionDate"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactAgriculturalActivity_farmActivityId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactAgriculturalActivity" ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_farmActivityId_fkey" FOREIGN KEY ("farmActivityId") REFERENCES "public"."FarmActivity"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactAgriculturalActivity_harvestId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactAgriculturalActivity" ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_harvestId_fkey" FOREIGN KEY ("harvestId") REFERENCES "public"."Harvest"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsFactAgriculturalActivity_cropCycleId_fkey') THEN
        ALTER TABLE "public"."AnalyticsFactAgriculturalActivity" ADD CONSTRAINT "AnalyticsFactAgriculturalActivity_cropCycleId_fkey" FOREIGN KEY ("cropCycleId") REFERENCES "public"."CropCycle"("id") ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsRefreshJob_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsRefreshJob" ADD CONSTRAINT "AnalyticsRefreshJob_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsDataQualityCheck_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsDataQualityCheck" ADD CONSTRAINT "AnalyticsDataQualityCheck_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsSnapshot_organizationId_fkey') THEN
        ALTER TABLE "public"."AnalyticsSnapshot" ADD CONSTRAINT "AnalyticsSnapshot_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnalyticsSnapshot_sourceJobId_fkey') THEN
        ALTER TABLE "public"."AnalyticsSnapshot" ADD CONSTRAINT "AnalyticsSnapshot_sourceJobId_fkey" FOREIGN KEY ("sourceJobId") REFERENCES "public"."AnalyticsRefreshJob"("id") ON DELETE SET NULL;
    END IF;
END $$;

-- Mark migration complete
SELECT 'Phase O data warehouse migration applied successfully' AS status;
