import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { EntitlementModule } from './entitlement.module.js';
import { PaymentProviderRegistryModule } from '../payments/payment-provider-registry.module.js';
import { BillingController } from './billing.controller.js';
import { FinanceController } from './finance.controller.js';
import { SubscriptionController } from './subscription.controller.js';
import { FinanceService } from './finance.service.js';
import { CryptoConversionService } from './crypto-conversion.service.js';
import { FinanceEntitlementService } from './finance-entitlement.service.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { AddOnMarketplaceController } from './addon-marketplace.controller.js';
import { InvoiceController } from './invoice.controller.js';
import { SubscriptionActivationController } from './subscription-activation.controller.js';
import { InvoiceService } from './invoice.service.js';
import { SubscriptionActivationService } from './subscription-activation.service.js';
import { AddOnMarketplaceService } from './addon-marketplace.service.js';
import { PaymentModule } from '../payments/payment.module.js';
import { BillingCoreModule } from '../billing-core/billing-core.module.js';

@Module({
  imports: [
    OrganizationsModule,
    PrismaModule,
    EntitlementModule,
    PaymentProviderRegistryModule,
    PricingModule,
    PaymentModule,
    BillingCoreModule,
  ],
  controllers: [
    BillingController,
    FinanceController,
    SubscriptionController,
    AddOnMarketplaceController,
    InvoiceController,
    SubscriptionActivationController,
  ],
  providers: [
    FinanceService,
    CryptoConversionService,
    FinanceEntitlementService,
    InvoiceService,
    SubscriptionActivationService,
    AddOnMarketplaceService,
  ],
  exports: [
    BillingCoreModule,
    EntitlementModule,
    PaymentProviderRegistryModule,
    FinanceService,
    CryptoConversionService,
    FinanceEntitlementService,
    InvoiceService,
    SubscriptionActivationService,
    AddOnMarketplaceService,
  ],
})
export class BillingModule {}
