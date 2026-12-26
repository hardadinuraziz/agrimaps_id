import { Injectable, Logger } from '@nestjs/common';

export abstract class BaseBankAdapter {
  protected readonly logger = new Logger(this.constructor.name);

  protected async fetchJson(
    url: string,
    options: RequestInit = {},
  ): Promise<any> {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      return response.json();
    }
    return response.text();
  }

  protected async handleError(error: unknown): Promise<never> {
    if (error instanceof Error) {
      this.logger.error(error.message, error.stack);
      throw error;
    }
    this.logger.error(String(error));
    throw new Error(String(error));
  }
}
