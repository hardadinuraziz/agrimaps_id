-- Migration: Phase M - Customer & Client Management System
-- Adds customer lifecycle management, support tickets, onboarding,
-- health scoring, documents, notifications, and organization profile extensions.
-- 12 models, 7 enums.
-- Additive only: no existing tables or columns are modified.

-- ============================================================================
-- Enum types
-- ============================================================================

CREATE TYPE "CustomerLifecycleStage" AS ENUM (
  'LEAD',
  'PROSPECT',
  'QUALIFIED',
  'DEMO',
  'NEGOTIATION',
  'CUSTOMER',
  'ONBOARDING',
  'ACTIVE',
  'RENEWAL',
  'RETAINED',
  'INACTIVE',
  'SUSPENDED',
  'CHURNED',
  'ARCHIVED'
);

CREATE TYPE "CustomerClassification" AS ENUM (
  'SMALLHOLDER',
  'COMMERCIAL',
  'ENTERPRISE',
  'COOPERATIVE'
);

CREATE TYPE "CustomerSource" AS ENUM (
  'WEBSITE',
  'REFERRAL',
  'MARKETING_CAMPAIGN',
  'DIRECT_SALES',
  'PARTNER',
  'EVENT'
);

CREATE TYPE "CustomerPriority" AS ENUM (
  'LOW',
  'NORMAL',
  'HIGH',
  'VIP'
);

CREATE TYPE "SupportTicketStatus" AS ENUM (
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'WAITING_FOR_CUSTOMER',
  'RESOLVED',
  'CLOSED'
);

CREATE TYPE "SupportTicketPriority" AS ENUM (
  'LOW',
  'NORMAL',
  'HIGH',
  'CRITICAL'
);

CREATE TYPE "SupportTicketCategory" AS ENUM (
  'TECHNICAL',
  'BILLING',
  'ACCESS',
  'FEATURE_REQUEST',
  'BUG_REPORT',
  'GENERAL'
);

-- ============================================================================
-- CustomerLifecycle
-- ============================================================================

CREATE TABLE "public"."CustomerLifecycle" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT,
    "stage" "CustomerLifecycleStage" NOT NULL DEFAULT 'LEAD',
    "classification" "CustomerClassification",
    "industry" TEXT,
    "source" "CustomerSource",
    "sourceDetail" TEXT,
    "accountManagerId" TEXT,
    "estimatedValueMinor" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "expectedCloseDate" TIMESTAMP(3),
    "convertedAt" TIMESTAMP(3),
    "convertedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    CONSTRAINT "CustomerLifecycle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerLifecycle_organizationId_idx" ON "public"."CustomerLifecycle"("organizationId");
CREATE INDEX "CustomerLifecycle_customerId_idx" ON "public"."CustomerLifecycle"("customerId");
CREATE INDEX "CustomerLifecycle_stage_idx" ON "public"."CustomerLifecycle"("stage");
CREATE INDEX "CustomerLifecycle_accountManagerId_idx" ON "public"."CustomerLifecycle"("accountManagerId");

ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "public"."Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerLifecycle"
ADD CONSTRAINT "CustomerLifecycle_accountManagerId_fkey"
FOREIGN KEY ("accountManagerId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- CustomerActivity
-- ============================================================================

CREATE TABLE "public"."CustomerActivity" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerLifecycleId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT,
    "activityDate" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerActivity_organizationId_idx" ON "public"."CustomerActivity"("organizationId");
CREATE INDEX "CustomerActivity_customerLifecycleId_idx" ON "public"."CustomerActivity"("customerLifecycleId");
CREATE INDEX "CustomerActivity_activityDate_idx" ON "public"."CustomerActivity"("activityDate");

ALTER TABLE "public"."CustomerActivity"
ADD CONSTRAINT "CustomerActivity_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerActivity"
ADD CONSTRAINT "CustomerActivity_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- CustomerNote
-- ============================================================================

CREATE TABLE "public"."CustomerNote" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerLifecycleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerNote_organizationId_idx" ON "public"."CustomerNote"("organizationId");
CREATE INDEX "CustomerNote_customerLifecycleId_idx" ON "public"."CustomerNote"("customerLifecycleId");

ALTER TABLE "public"."CustomerNote"
ADD CONSTRAINT "CustomerNote_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerNote"
ADD CONSTRAINT "CustomerNote_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- CustomerFollowUp
-- ============================================================================

CREATE TABLE "public"."CustomerFollowUp" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerLifecycleId" TEXT NOT NULL,
    "followUpType" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "completedBy" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerFollowUp_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerFollowUp_organizationId_idx" ON "public"."CustomerFollowUp"("organizationId");
CREATE INDEX "CustomerFollowUp_customerLifecycleId_idx" ON "public"."CustomerFollowUp"("customerLifecycleId");
CREATE INDEX "CustomerFollowUp_dueDate_idx" ON "public"."CustomerFollowUp"("dueDate");
CREATE INDEX "CustomerFollowUp_status_idx" ON "public"."CustomerFollowUp"("status");

ALTER TABLE "public"."CustomerFollowUp"
ADD CONSTRAINT "CustomerFollowUp_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerFollowUp"
ADD CONSTRAINT "CustomerFollowUp_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- SupportTicket
-- ============================================================================

CREATE TABLE "public"."SupportTicket" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ticketNumber" TEXT NOT NULL,
    "customerLifecycleId" TEXT,
    "requesterId" TEXT NOT NULL,
    "assigneeId" TEXT,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "SupportTicketCategory" NOT NULL,
    "priority" "SupportTicketPriority" NOT NULL DEFAULT 'NORMAL',
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
    "slaDueAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "satisfactionRating" INTEGER,
    "satisfactionComment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SupportTicket_ticketNumber_key" ON "public"."SupportTicket"("ticketNumber");
CREATE INDEX "SupportTicket_organizationId_idx" ON "public"."SupportTicket"("organizationId");
CREATE INDEX "SupportTicket_status_idx" ON "public"."SupportTicket"("status");
CREATE INDEX "SupportTicket_priority_idx" ON "public"."SupportTicket"("priority");
CREATE INDEX "SupportTicket_assigneeId_idx" ON "public"."SupportTicket"("assigneeId");
CREATE INDEX "SupportTicket_requesterId_idx" ON "public"."SupportTicket"("requesterId");
CREATE INDEX "SupportTicket_ticketNumber_idx" ON "public"."SupportTicket"("ticketNumber");

ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_requesterId_fkey"
FOREIGN KEY ("requesterId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."SupportTicket"
ADD CONSTRAINT "SupportTicket_assigneeId_fkey"
FOREIGN KEY ("assigneeId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- SupportTicketComment
-- ============================================================================

CREATE TABLE "public"."SupportTicketComment" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SupportTicketComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SupportTicketComment_ticketId_idx" ON "public"."SupportTicketComment"("ticketId");
CREATE INDEX "SupportTicketComment_authorId_idx" ON "public"."SupportTicketComment"("authorId");
CREATE INDEX "SupportTicketComment_isInternal_idx" ON "public"."SupportTicketComment"("isInternal");

ALTER TABLE "public"."SupportTicketComment"
ADD CONSTRAINT "SupportTicketComment_ticketId_fkey"
FOREIGN KEY ("ticketId") REFERENCES "public"."SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."SupportTicketComment"
ADD CONSTRAINT "SupportTicketComment_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- CustomerOnboarding
-- ============================================================================

CREATE TABLE "public"."CustomerOnboarding" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "completedSteps" JSON NOT NULL DEFAULT '[]',
    "skippedSteps" JSON NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerOnboarding_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerOnboarding_organizationId_idx" ON "public"."CustomerOnboarding"("organizationId");
CREATE INDEX "CustomerOnboarding_userId_idx" ON "public"."CustomerOnboarding"("userId");
CREATE INDEX "CustomerOnboarding_status_idx" ON "public"."CustomerOnboarding"("status");

ALTER TABLE "public"."CustomerOnboarding"
ADD CONSTRAINT "CustomerOnboarding_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerOnboarding"
ADD CONSTRAINT "CustomerOnboarding_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- CustomerHealthScore
-- ============================================================================

CREATE TABLE "public"."CustomerHealthScore" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerLifecycleId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "level" TEXT NOT NULL,
    "factors" JSON NOT NULL DEFAULT '{}',
    "lastCalculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calculatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerHealthScore_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerHealthScore_organizationId_idx" ON "public"."CustomerHealthScore"("organizationId");
CREATE INDEX "CustomerHealthScore_customerLifecycleId_idx" ON "public"."CustomerHealthScore"("customerLifecycleId");
CREATE INDEX "CustomerHealthScore_score_idx" ON "public"."CustomerHealthScore"("score");
CREATE INDEX "CustomerHealthScore_level_idx" ON "public"."CustomerHealthScore"("level");

ALTER TABLE "public"."CustomerHealthScore"
ADD CONSTRAINT "CustomerHealthScore_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerHealthScore"
ADD CONSTRAINT "CustomerHealthScore_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- CustomerDocument
-- ============================================================================

CREATE TABLE "public"."CustomerDocument" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerLifecycleId" TEXT,
    "supportTicketId" TEXT,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT,
    "fileSize" INTEGER,
    "category" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL DEFAULT true,
    "uploadedBy" TEXT NOT NULL,
    "downloadedAt" TIMESTAMP(3),
    "downloadedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerDocument_organizationId_idx" ON "public"."CustomerDocument"("organizationId");
CREATE INDEX "CustomerDocument_customerLifecycleId_idx" ON "public"."CustomerDocument"("customerLifecycleId");
CREATE INDEX "CustomerDocument_supportTicketId_idx" ON "public"."CustomerDocument"("supportTicketId");
CREATE INDEX "CustomerDocument_category_idx" ON "public"."CustomerDocument"("category");

ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_customerLifecycleId_fkey"
FOREIGN KEY ("customerLifecycleId") REFERENCES "public"."CustomerLifecycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerDocument"
ADD CONSTRAINT "CustomerDocument_supportTicketId_fkey"
FOREIGN KEY ("supportTicketId") REFERENCES "public"."SupportTicket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- CustomerNotification
-- ============================================================================

CREATE TABLE "public"."CustomerNotification" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "actionUrl" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerNotification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerNotification_organizationId_idx" ON "public"."CustomerNotification"("organizationId");
CREATE INDEX "CustomerNotification_userId_idx" ON "public"."CustomerNotification"("userId");
CREATE INDEX "CustomerNotification_isRead_idx" ON "public"."CustomerNotification"("isRead");
CREATE INDEX "CustomerNotification_type_idx" ON "public"."CustomerNotification"("type");

ALTER TABLE "public"."CustomerNotification"
ADD CONSTRAINT "CustomerNotification_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."CustomerNotification"
ADD CONSTRAINT "CustomerNotification_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- OrganizationProfile
-- ============================================================================

CREATE TABLE "public"."OrganizationProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "businessType" TEXT,
    "industry" TEXT,
    "taxId" TEXT,
    "website" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT,
    "logoUrl" TEXT,
    "documents" JSON NOT NULL DEFAULT '[]',
    "departments" JSON NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    CONSTRAINT "OrganizationProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationProfile_organizationId_key" ON "public"."OrganizationProfile"("organizationId");
CREATE INDEX "OrganizationProfile_organizationId_idx" ON "public"."OrganizationProfile"("organizationId");

ALTER TABLE "public"."OrganizationProfile"
ADD CONSTRAINT "OrganizationProfile_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- OrganizationDepartment
-- ============================================================================

CREATE TABLE "public"."OrganizationDepartment" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "headId" TEXT,
    "memberCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OrganizationDepartment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrganizationDepartment_organizationId_idx" ON "public"."OrganizationDepartment"("organizationId");
CREATE INDEX "OrganizationDepartment_isActive_idx" ON "public"."OrganizationDepartment"("isActive");

ALTER TABLE "public"."OrganizationDepartment"
ADD CONSTRAINT "OrganizationDepartment_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public"."OrganizationDepartment"
ADD CONSTRAINT "OrganizationDepartment_headId_fkey"
FOREIGN KEY ("headId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
