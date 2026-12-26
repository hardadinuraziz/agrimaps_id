import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiPlatformClient } from './ai-platform.client.js';

@Module({
  imports: [ConfigModule],
  providers: [AiPlatformClient],
  exports: [AiPlatformClient],
})
export class AiPlatformModule {}
