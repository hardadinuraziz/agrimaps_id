import { Module } from '@nestjs/common';
import { BankProviderRegistry } from './bank-provider-registry.service.js';

const BANK_PROVIDERS = 'BANK_PROVIDERS';

@Module({
  providers: [
    BankProviderRegistry,
    { provide: 'BANK_PROVIDERS', useValue: [] },
  ],
  exports: [BankProviderRegistry],
})
export class BankModule {
  static registerProviders(providers: any[]) {
    return {
      module: BankModule,
      providers: [
        ...providers,
        { provide: BANK_PROVIDERS, useValue: providers },
        BankProviderRegistry,
      ],
      exports: [BankProviderRegistry],
    };
  }
}
