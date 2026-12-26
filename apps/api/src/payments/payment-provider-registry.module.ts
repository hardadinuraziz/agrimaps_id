import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { StripeProvider } from './providers/stripe.provider.js';
import { MidtransProvider } from './providers/midtrans.provider.js';
import { XenditProvider } from './providers/xendit.provider.js';
import { CryptoProvider } from './providers/crypto.provider.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';

@Module({
  imports: [PrismaModule],
  providers: [
    StripeProvider,
    MidtransProvider,
    XenditProvider,
    CryptoProvider,
    PaymentProviderRegistry,
  ],
  exports: [PaymentProviderRegistry],
})
export class PaymentProviderRegistryModule {}
