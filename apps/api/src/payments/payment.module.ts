import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { PaymentProviderRegistryModule } from './payment-provider-registry.module.js';
import { PaymentGatewayService } from './payment-gateway.service.js';
import { PaymentAutomationService } from './payment-automation.service.js';
import { BillingPaymentService } from './billing-payment.service.js';
import { PaymentController } from './payment.controller.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { CheckoutService } from './checkout.service.js';
import { PaymentValidationService } from './payment-validation.service.js';
import { CheckoutController } from './checkout.controller.js';
import { BillingCoreModule } from '../billing-core/billing-core.module.js';

@Module({
  imports: [
    BillingCoreModule,
    OrganizationsModule,
    PrismaModule,
    PricingModule,
    PaymentProviderRegistryModule,
  ],
  controllers: [PaymentController, CheckoutController],
  providers: [
    PaymentGatewayService,
    PaymentAutomationService,
    BillingPaymentService,
    PaymentLedgerService,
    CheckoutService,
    PaymentValidationService,
  ],
  exports: [
    PaymentGatewayService,
    PaymentAutomationService,
    BillingPaymentService,
    PaymentLedgerService,
    CheckoutService,
    PaymentValidationService,
  ],
})
export class PaymentModule {}
