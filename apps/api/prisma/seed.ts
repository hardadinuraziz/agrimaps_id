import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as bcrypt from 'bcryptjs';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../../../database/prisma/contract.d.ts';
import contractJson from '../../../database/prisma/contract.json' with { type: 'json' };

const currentDir = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(currentDir, '../.env') });
config({ path: resolve(currentDir, '../../../.env') });

const contract = contractFromJson<Contract>(contractJson);

const db = postgres({
  contract,
  url: process.env.DATABASE_URL!,
});

async function main() {
  await db.connect();

  const passwordHash = await bcrypt.hash('AgriMap#2026', 10);

  // --- Admin / Seed User ---
  const user = await db.orm.public.User.upsert({
    where: { id: 'seed_user_000000000001' },
    update: {
      name: 'Admin AgriMap',
      role: 'ADMIN',
      passwordHash,
      updatedAt: new Date(),
    },
    create: {
      id: 'seed_user_000000000001',
      email: 'seed@agrimap.ai',
      name: 'Admin AgriMap',
      role: 'ADMIN',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Organization ---
  const org = await db.orm.public.Organization.upsert({
    where: { id: 'seed_org_000000000001' },
    update: {
      name: 'AgriMap Nusantara',
      updatedAt: new Date(),
    },
    create: {
      id: 'seed_org_000000000001',
      name: 'AgriMap Nusantara',
      slug: 'seed-org',
      description: 'Organisasi demonstrasi utama AgriMap AI',
      ownerId: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Membership (OWNER) ---
  await db.orm.public.Membership.upsert({
    where: { id: 'seed_membership_000000000001' },
    update: {},
    create: {
      id: 'seed_membership_000000000001',
      organizationId: org.id,
      userId: user.id,
      role: 'OWNER',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Published Pricing Plans & Prices (IDR & USD) ---
  const plansData = [
    {
      id: 'seed_plan_free_001',
      key: 'free',
      name: 'Starter (Free)',
      description: 'Pemetaan dasar untuk petani mandiri',
      billingUnit: 'per_user',
      features: { gisMeasurement: true, satelliteBasic: false, financeModule: false },
      limits: { maxFarms: 2, maxFields: 10 },
      idrMonthly: 0,
      usdMonthly: 0,
    },
    {
      id: 'seed_plan_pro_001',
      key: 'pro',
      name: 'AgriMap Pro',
      description: 'Manajemen kebun, GIS lanjutan, dan akuntansi agrikultur',
      billingUnit: 'per_organization',
      features: { gisMeasurement: true, satelliteBasic: true, financeModule: true },
      limits: { maxFarms: 25, maxFields: 250 },
      idrMonthly: 49900000, // Rp 499.000,00 in sen
      usdMonthly: 3500,     // $35.00 in cents
    },
    {
      id: 'seed_plan_enterprise_001',
      key: 'enterprise',
      name: 'AgriMap Enterprise',
      description: 'Digital Twin, multi-entitas keuangan, SLA prioritas, dan BI/KPI penuh',
      billingUnit: 'per_organization',
      features: { gisMeasurement: true, satelliteBasic: true, financeModule: true, digitalTwin: true, biKpi: true },
      limits: { maxFarms: 9999, maxFields: 99999 },
      idrMonthly: 249900000, // Rp 2.499.000,00 in sen
      usdMonthly: 17500,     // $175.00 in cents
    },
  ] as const;

  for (const p of plansData) {
    await (db.orm.public as any).Plan.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        description: p.description,
        isActive: true,
        updatedAt: new Date(),
      },
      create: {
        id: p.id,
        key: p.key,
        name: p.name,
        description: p.description,
        billingUnit: p.billingUnit,
        isActive: true,
        features: p.features,
        limits: p.limits,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    await (db.orm.public as any).PlanPrice.upsert({
      where: { id: `${p.id}_idr_m` },
      update: { amount: p.idrMonthly, status: 'PUBLISHED', updatedAt: new Date() },
      create: {
        id: `${p.id}_idr_m`,
        planId: p.id,
        currency: 'IDR',
        interval: 'MONTHLY',
        amount: p.idrMonthly,
        priceType: 'STANDARD',
        status: 'PUBLISHED',
        version: 1,
        effectiveDate: new Date('2026-01-01T00:00:00Z'),
        createdBy: user.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    await (db.orm.public as any).PlanPrice.upsert({
      where: { id: `${p.id}_usd_m` },
      update: { amount: p.usdMonthly, status: 'PUBLISHED', updatedAt: new Date() },
      create: {
        id: `${p.id}_usd_m`,
        planId: p.id,
        currency: 'USD',
        interval: 'MONTHLY',
        amount: p.usdMonthly,
        priceType: 'STANDARD',
        status: 'PUBLISHED',
        version: 1,
        effectiveDate: new Date('2026-01-01T00:00:00Z'),
        createdBy: user.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  // --- Finance Entity ---
  const finEntity = await (db.orm.public as any).FinanceEntity.upsert({
    where: { id: 'seed_fin_entity_000000000001' },
    update: {},
    create: {
      id: 'seed_fin_entity_000000000001',
      key: 'agrimap-nusantara-id',
      name: 'PT AgriMap Nusantara (IDR)',
      scope: 'ORGANIZATION',
      functionalCurrency: 'IDR',
      reportingCurrency: 'IDR',
      timezone: 'Asia/Jakarta',
      country: 'ID',
      organizationId: org.id,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Sample Farm & GeoJSON Field ---
  const farm = await (db.orm.public as any).Farm.upsert({
    where: { id: 'seed_farm_000000000001' },
    update: {},
    create: {
      id: 'seed_farm_000000000001',
      name: 'Kebun Padi Subang Utara',
      description: 'Lahan percontohan irigasi teknis Jawa Barat',
      address: 'Kec. Pamanukan, Kab. Subang, Jawa Barat',
      location: '-6.2845, 107.8192',
      areaHectares: '12.50',
      status: 'ACTIVE',
      userId: user.id,
      organizationId: org.id,
      financeEntityId: finEntity.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  const sampleGeoJson = JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [
        [107.818, -6.285],
        [107.821, -6.285],
        [107.821, -6.283],
        [107.818, -6.283],
        [107.818, -6.285],
      ],
    ],
  });

  await (db.orm.public as any).Field.upsert({
    where: { id: 'seed_field_000000000001' },
    update: {},
    create: {
      id: 'seed_field_000000000001',
      name: 'Petak Sawah Blok A1',
      fieldCode: 'SBG-A1',
      cropType: 'Padi Ciherang',
      status: 'ACTIVE',
      areaHectares: '7.35',
      perimeterMeters: '1086.00',
      boundaryGeoJson: sampleGeoJson,
      farmId: farm.id,
      financeEntityId: finEntity.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- CustomerLifecycle ---
  const lifecycle = await db.orm.public.CustomerLifecycle.upsert({
    where: { id: 'seed_lifecycle_000000000001' },
    update: {},
    create: {
      id: 'seed_lifecycle_000000000001',
      organizationId: org.id,
      stage: 'ACTIVE',
      classification: 'ENTERPRISE',
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- CustomerSegment ---
  const segment = await db.orm.public.CustomerSegment.upsert({
    where: { id: 'seed_segment_000000000001' },
    update: {},
    create: {
      id: 'seed_segment_000000000001',
      organizationId: org.id,
      name: 'High-Value Enterprise Farmers',
      description: 'Enterprise customers with high engagement and revenue',
      segmentType: 'DYNAMIC',
      rules: {
        minHealthScore: 70,
        minEngagementEvents: 5,
        classification: 'ENTERPRISE',
      },
      isActive: true,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await db.orm.public.CustomerSegmentMembership.upsert({
    where: { id: 'seed_segment_membership_000000000001' },
    update: {},
    create: {
      id: 'seed_segment_membership_000000000001',
      organizationId: org.id,
      segmentId: segment.id,
      customerLifecycleId: lifecycle.id,
      matchedAt: new Date(),
      createdAt: new Date(),
    },
  });

  // --- CustomerIntelligenceSnapshot ---
  await db.orm.public.CustomerIntelligenceSnapshot.upsert({
    where: { id: 'seed_intelligence_000000000001' },
    update: {},
    create: {
      id: 'seed_intelligence_000000000001',
      organizationId: org.id,
      customerLifecycleId: lifecycle.id,
      intelligenceType: 'CHURN_RISK',
      level: 'LOW',
      score: 15,
      confidence: 85,
      factors: {
        healthScore: 85,
        daysSinceLastActivity: 2,
        openCriticalTickets: 0,
        openHighTickets: 1,
        subscriptionPastDue: false,
        lifecycleStage: 'ACTIVE',
        contributingFactors: ['Healthy customer', 'Recently active'],
      },
      modelVersion: 'deterministic-v1',
      calculatedBy: user.id,
      calculatedAt: new Date(),
      createdAt: new Date(),
    },
  });

  await db.orm.public.CustomerIntelligenceSnapshot.upsert({
    where: { id: 'seed_intelligence_000000000002' },
    update: {},
    create: {
      id: 'seed_intelligence_000000000002',
      organizationId: org.id,
      customerLifecycleId: lifecycle.id,
      intelligenceType: 'ENGAGEMENT_SCORE',
      level: 'HIGH',
      score: 82,
      confidence: 80,
      factors: {
        daysSinceLastActivity: 1,
        recentActivityCount: 8,
        onboardingCompleted: true,
        healthScore: 85,
        subscriptionActive: true,
        contributingFactors: ['Active within last 7 days', 'High activity frequency'],
      },
      modelVersion: 'deterministic-v1',
      calculatedBy: user.id,
      calculatedAt: new Date(),
      createdAt: new Date(),
    },
  });

  // --- CustomerRiskAssessment ---
  await db.orm.public.CustomerRiskAssessment.upsert({
    where: { id: 'seed_risk_000000000001' },
    update: {},
    create: {
      id: 'seed_risk_000000000001',
      organizationId: org.id,
      customerLifecycleId: lifecycle.id,
      riskType: 'churn',
      riskLevel: 'LOW',
      riskScore: 15,
      factors: {
        healthScore: 85,
        daysSinceLastActivity: 2,
        openCriticalTickets: 0,
        openHighTickets: 1,
        subscriptionStatus: 'ACTIVE',
        renewalRiskScore: 15,
        contributingFactors: [],
      },
      recommendedActions: ['Monitor customer health monthly'],
      assessedAt: new Date(),
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date(),
    },
  });

  // --- CustomerSuccessPlan ---
  const csPlan = await db.orm.public.CustomerSuccessPlan.upsert({
    where: { id: 'seed_plan_000000000001' },
    update: {},
    create: {
      id: 'seed_plan_000000000001',
      organizationId: org.id,
      customerLifecycleId: lifecycle.id,
      title: 'Q1 Onboarding & Adoption Plan',
      description: 'Structured onboarding plan to drive feature adoption and early value realization',
      status: 'ACTIVE',
      startDate: new Date(),
      targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      completedAt: null,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- CustomerSuccessMilestone ---
  await db.orm.public.CustomerSuccessMilestone.upsert({
    where: { id: 'seed_milestone_000000000001' },
    update: {},
    create: {
      id: 'seed_milestone_000000000001',
      planId: csPlan.id,
      title: 'Initial Setup Complete',
      description: 'Complete initial farm mapping and sensor configuration',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      completedAt: null,
      status: 'PENDING',
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await db.orm.public.CustomerSuccessMilestone.upsert({
    where: { id: 'seed_milestone_000000000002' },
    update: {},
    create: {
      id: 'seed_milestone_000000000002',
      planId: csPlan.id,
      title: 'First Harvest Insight Delivered',
      description: 'Deliver first AI-powered harvest yield prediction',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      completedAt: null,
      status: 'PENDING',
      sortOrder: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- CustomerSuccessTask ---
  await db.orm.public.CustomerSuccessTask.upsert({
    where: { id: 'seed_task_000000000001' },
    update: {},
    create: {
      id: 'seed_task_000000000001',
      organizationId: org.id,
      planId: csPlan.id,
      customerLifecycleId: lifecycle.id,
      title: 'Schedule kickoff call',
      description: '30-minute kickoff call with customer stakeholder',
      taskType: 'onboarding_step',
      priority: 'HIGH',
      status: 'PENDING',
      assigneeId: user.id,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      completedAt: null,
      completedBy: null,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await db.orm.public.CustomerSuccessTask.upsert({
    where: { id: 'seed_task_000000000002' },
    update: {},
    create: {
      id: 'seed_task_000000000002',
      organizationId: org.id,
      planId: csPlan.id,
      customerLifecycleId: lifecycle.id,
      title: 'Review sensor data connectivity',
      description: 'Verify all IoT sensors are transmitting data',
      taskType: 'check_in',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      assigneeId: user.id,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      completedAt: null,
      completedBy: null,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Integration ---
  await db.orm.public.Integration.upsert({
    where: { id: 'seed_integration_000000000001' },
    update: {},
    create: {
      id: 'seed_integration_000000000001',
      organizationId: org.id,
      type: 'WEATHER',
      provider: 'open-meteo',
      status: 'CONNECTED',
      config: {
        baseUrl: 'https://api.open-meteo.com/v1/forecast',
        timeoutMs: 5000,
      },
      credentials: {},
      lastSyncedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await db.orm.public.Integration.upsert({
    where: { id: 'seed_integration_000000000002' },
    update: {},
    create: {
      id: 'seed_integration_000000000002',
      organizationId: org.id,
      type: 'SATELLITE',
      provider: 'sentinel-hub',
      status: 'DISCONNECTED',
      config: {
        baseUrl: 'https://services.sentinel-hub.com',
        timeoutMs: 10000,
      },
      credentials: {},
      lastSyncedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  // --- Sample BI Metric Definition ---
  await (db.orm.public as any).AnalyticsMetricDefinition.upsert({
    where: { id: 'seed_metric_000000000001' },
    update: {},
    create: {
      id: 'seed_metric_000000000001',
      organizationId: org.id,
      key: 'active_customers_count',
      name: 'Active Enterprise Customers',
      description: 'Total active customer lifecycles in organization',
      formula: 'COUNT(CustomerLifecycle)',
      aggregation: 'COUNT',
      unit: 'COUNT',
      currency: 'IDR',
      sourceEntity: 'CustomerLifecycle',
      sourceField: 'id',
      filters: {},
      category: 'customer',
      isActive: true,
      createdBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });

  console.log('Database seed completed successfully (Admin user, Org, Pricing Plans, Farm/Field, Finance, CRM, and BI Metric).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (typeof db.close === 'function') {
      await db.close();
    }
  });
