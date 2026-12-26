import { Module, ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { AiPlatformModule } from './ai-platform/ai-platform.module.js';
import { BillingModule } from './billing/billing.module.js';
import { FarmsModule } from './farms/farms.module.js';
import { FieldsModule } from './fields/fields.module.js';
import { GisModule } from './gis/gis.module.js';
import { MembershipsModule } from './memberships/memberships.module.js';
import { MeasurementsModule } from './measurements/measurements.module.js';
import { OrganizationsModule } from './organizations/organizations.module.js';
import { PaymentModule } from './payments/payment.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UsersModule } from './users/users.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { AgricultureModule } from './agriculture/agriculture.module.js';
import { MdmModule } from './mdm/mdm.module.js';
import { DigitalTwinModule } from './digital-twin/digital-twin.module.js';
import { PricingModule } from './pricing/pricing.module.js';
import { PricingApprovalModule } from './pricing/pricing-approval.module.js';
import { PlatformAuthorizationModule } from './auth/platform-authorization.module.js';
import { CustomerLifecycleModule } from './customers/customers.module.js';
import { CustomerActivityModule } from './customers/activities/customer-activity.module.js';
import { CustomerNoteModule } from './customers/notes/customer-note.module.js';
import { CustomerFollowUpModule } from './customers/follow-ups/customer-follow-up.module.js';
import { SupportTicketModule } from './support/support-ticket.module.js';
import { SupportTicketCommentModule } from './support/support-ticket-comment.module.js';
import { CustomerOnboardingModule } from './onboarding/customer-onboarding.module.js';
import { CustomerHealthScoreModule } from './customer-success/customer-health-score.module.js';
import { CustomerDocumentModule } from './documents/customer-document.module.js';
import { CustomerNotificationModule } from './notifications/customer-notification.module.js';
import { OrganizationProfileModule } from './organizations/profile/organization-profile.module.js';
import { CustomerAuditModule } from './audit/customer-audit.module.js';
import { Customer360Module } from './customer-360/customer-360.module.js';
import { CustomerSegmentationModule } from './customer-segmentation/customer-segmentation.module.js';
import { CustomerIntelligenceModule } from './customer-intelligence/customer-intelligence.module.js';
import { SLAPolicyModule } from './sla/sla.module.js';
import { AIModule } from './ai-support/ai-support.module.js';
import { CustomerSuccessOpsModule } from './customer-success-ops/customer-success-ops.module.js';
import { EnterpriseIntegrationModule } from './enterprise-integration/enterprise-integration.module.js';
import { ExecutiveDashboardModule } from './executive-dashboard/executive-dashboard.module.js';
import { BiKpiEngineModule } from './bi-kpi-engine/bi-kpi-engine.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AiPlatformModule,
    UsersModule,
    OrganizationsModule,
    MembershipsModule,
    FarmsModule,
    FieldsModule,
    GisModule,
    MeasurementsModule,
    MdmModule,
    DigitalTwinModule,
    BillingModule,
    PaymentModule,
    FinanceModule,
    AgricultureModule,
    PricingModule,
    PricingApprovalModule,
    PlatformAuthorizationModule,
    CustomerLifecycleModule,
    CustomerActivityModule,
    CustomerNoteModule,
    CustomerFollowUpModule,
    SupportTicketModule,
    SupportTicketCommentModule,
    CustomerOnboardingModule,
    CustomerHealthScoreModule,
    CustomerDocumentModule,
    CustomerNotificationModule,
    OrganizationProfileModule,
    CustomerAuditModule,
    Customer360Module,
    CustomerSegmentationModule,
    CustomerIntelligenceModule,
    SLAPolicyModule,
    AIModule,
    CustomerSuccessOpsModule,
    EnterpriseIntegrationModule,
    ExecutiveDashboardModule,
    BiKpiEngineModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useClass: ValidationPipe,
    },
  ],
})
export class AppModule { }
