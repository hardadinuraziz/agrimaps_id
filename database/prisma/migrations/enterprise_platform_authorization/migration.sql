-- Migration: Enterprise Platform Authorization
-- Adds granular permission-based access control, administrator invitations,
-- session management, MFA, audit logging, and persistent pricing approval/audit.
--
-- IMPORTANT: Do NOT run this migration against a production database without
-- explicit approval. This file documents the schema impact only.

-- ============================================================================
-- Permission model
-- ============================================================================
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Permission_key_key" ON "Permission"("key");
CREATE INDEX "Permission_category_idx" ON "Permission"("category");
CREATE INDEX "Permission_isActive_idx" ON "Permission"("isActive");

-- ============================================================================
-- RolePermission junction model
-- ============================================================================
CREATE TABLE "RolePermission" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "grantedBy" TEXT,
    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "RolePermission_role_permissionId_key" ON "RolePermission"("role", "permissionId");
CREATE INDEX "RolePermission_role_idx" ON "RolePermission"("role");
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- ============================================================================
-- AdministratorInvitation model
-- ============================================================================
CREATE TABLE "AdministratorInvitation" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "invitedBy" TEXT NOT NULL,
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdministratorInvitation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AdministratorInvitation_invitedBy_fkey" FOREIGN KEY ("invitedBy") REFERENCES "User"("id") ON DELETE CASCADE,
    CONSTRAINT "AdministratorInvitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL
);

CREATE UNIQUE INDEX "AdministratorInvitation_token_key" ON "AdministratorInvitation"("token");
CREATE INDEX "AdministratorInvitation_email_idx" ON "AdministratorInvitation"("email");
CREATE INDEX "AdministratorInvitation_expiresAt_idx" ON "AdministratorInvitation"("expiresAt");
CREATE INDEX "AdministratorInvitation_role_idx" ON "AdministratorInvitation"("role");

-- ============================================================================
-- AdministratorSession model
-- ============================================================================
CREATE TABLE "AdministratorSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdministratorSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AdministratorSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "AdministratorSession_token_key" ON "AdministratorSession"("token");
CREATE INDEX "AdministratorSession_userId_idx" ON "AdministratorSession"("userId");
CREATE INDEX "AdministratorSession_expiresAt_idx" ON "AdministratorSession"("expiresAt");

-- ============================================================================
-- AdministratorMfa model
-- ============================================================================
CREATE TABLE "AdministratorMfa" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "recoveryCodes" JSONB NOT NULL DEFAULT '[]',
    "lastVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdministratorMfa_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AdministratorMfa_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "AdministratorMfa_userId_key" ON "AdministratorMfa"("userId");
CREATE INDEX "AdministratorMfa_isEnabled_idx" ON "AdministratorMfa"("isEnabled");

-- ============================================================================
-- AdministratorAuditLog model
-- ============================================================================
CREATE TABLE "AdministratorAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "oldValues" JSONB NOT NULL DEFAULT '{}',
    "newValues" JSONB NOT NULL DEFAULT '{}',
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdministratorAuditLog_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AdministratorAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX "AdministratorAuditLog_actorId_idx" ON "AdministratorAuditLog"("actorId");
CREATE INDEX "AdministratorAuditLog_action_idx" ON "AdministratorAuditLog"("action");
CREATE INDEX "AdministratorAuditLog_entityType_entityId_idx" ON "AdministratorAuditLog"("entityType", "entityId");
CREATE INDEX "AdministratorAuditLog_timestamp_idx" ON "AdministratorAuditLog"("timestamp");

-- ============================================================================
-- PriceApprovalRequest model (persistent replacement for in-memory store)
-- ============================================================================
CREATE TABLE "PriceApprovalRequest" (
    "id" TEXT NOT NULL,
    "planPriceId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "requestedBy" TEXT,
    "approvedBy" TEXT,
    "requestedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "effectiveDate" TIMESTAMP(3),
    "scheduledPublishAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PriceApprovalRequest_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PriceApprovalRequest_requestedBy_fkey" FOREIGN KEY ("requestedBy") REFERENCES "User"("id") ON DELETE SET NULL,
    CONSTRAINT "PriceApprovalRequest_approvedBy_fkey" FOREIGN KEY ("approvedBy") REFERENCES "User"("id") ON DELETE SET NULL
);

CREATE UNIQUE INDEX "PriceApprovalRequest_planPriceId_key" ON "PriceApprovalRequest"("planPriceId");
CREATE INDEX "PriceApprovalRequest_status_idx" ON "PriceApprovalRequest"("status");
CREATE INDEX "PriceApprovalRequest_version_idx" ON "PriceApprovalRequest"("version");

-- ============================================================================
-- PriceAuditLogEntry model (persistent replacement for in-memory store)
-- ============================================================================
CREATE TABLE "PriceAuditLogEntry" (
    "id" TEXT NOT NULL,
    "planPriceId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "oldValues" JSONB NOT NULL DEFAULT '{}',
    "newValues" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceAuditLogEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PriceAuditLogEntry_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL
);

CREATE INDEX "PriceAuditLogEntry_planPriceId_idx" ON "PriceAuditLogEntry"("planPriceId");
CREATE INDEX "PriceAuditLogEntry_action_idx" ON "PriceAuditLogEntry"("action");
CREATE INDEX "PriceAuditLogEntry_createdAt_idx" ON "PriceAuditLogEntry"("createdAt");
