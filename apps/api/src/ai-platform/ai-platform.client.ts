import { Injectable } from '@nestjs/common';
import { createHmac } from 'crypto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiPlatformClient {
  constructor(private readonly config: ConfigService) {}

  private secret(): string {
    return this.config.get<string>('AI_PLATFORM_INTERNAL_SECRET', 'change-me-in-production');
  }

  sign(context: Record<string, unknown>): { raw: string; signature: string } {
    const raw = JSON.stringify(context);
    const signature = createHmac('sha256', this.secret()).update(raw).digest('hex');
    return { raw, signature };
  }

  async call(path: string, context: Record<string, unknown>, body?: unknown): Promise<unknown> {
    const { raw, signature } = this.sign(context);
    const baseUrl = this.config.get<string>('AI_PLATFORM_BASE_URL', 'http://127.0.0.1:8010');
    const res = await fetch(`${baseUrl}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Context': raw,
        'X-Internal-Signature': signature,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`AI platform error ${res.status}`);
    return res.json();
  }
}
