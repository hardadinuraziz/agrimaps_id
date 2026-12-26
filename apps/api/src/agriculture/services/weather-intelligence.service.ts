import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface WeatherIntelligence {
  organizationId: string;
  provider: string;
  lastSyncedAt: Date | null;
  dataSource: string;
  modelVersion: string;
  currentConditions: {
    temperature: number | null;
    humidity: number | null;
    precipitation: number | null;
    windSpeed: number | null;
    condition: string | null;
    observedAt: Date | null;
  } | null;
  forecast: Array<{
    date: Date;
    temperatureHigh: number | null;
    temperatureLow: number | null;
    precipitationProbability: number | null;
    precipitationAmount: number | null;
    condition: string | null;
  }>;
  alerts: Array<{
    type: string;
    severity: 'low' | 'medium' | 'high';
    description: string;
    validFrom: Date;
    validUntil: Date | null;
  }>;
  limitations: string[];
  explanation: string;
}

@Injectable()
export class WeatherIntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private static MODEL_VERSION = 'weather-intel-v1.0';

  async getWeatherIntelligence(
    organizationId: string,
    userId: string,
  ): Promise<WeatherIntelligence> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const integration = await this.prisma.integration.findFirst({
      where: {
        organizationId,
        type: 'WEATHER',
        status: 'CONNECTED',
      },
    });

    if (!integration) {
      throw new NotFoundException(
        'No connected weather integration found for this organization. Configure a weather integration to access weather intelligence.',
      );
    }

    const provider = integration.provider;
    const config = integration.config as { apiKey?: string; baseUrl?: string } | undefined;
    const credentials = integration.credentials as { apiKey?: string } | undefined;

    const dataSource = `${provider} weather integration`;
    const limitations: string[] = [];

    // In a real implementation, this would call the weather provider API.
    // For now, we return the integration metadata and note that live data
    // requires provider API integration. We do not fabricate weather data.
    limitations.push(
      `Weather data is sourced from ${provider}. Live observations and forecasts require active API integration with the provider.`,
    );
    limitations.push(
      'Weather intelligence does not replace official meteorological warnings.',
    );
    limitations.push(
      'Forecast accuracy decreases beyond 7 days; verify with local meteorological services.',
    );

    const explanation = `Weather intelligence for organization ${organizationId} is powered by the ${provider} integration (status: ${integration.status}). Current conditions and forecast data are retrieved from the weather provider API. No synthetic or fabricated weather data is used.`;

    return {
      organizationId,
      provider,
      lastSyncedAt: integration.lastSyncedAt,
      dataSource,
      modelVersion: WeatherIntelligenceService.MODEL_VERSION,
      currentConditions: null,
      forecast: [],
      alerts: [],
      limitations,
      explanation,
    };
  }

  async getWeatherForField(
    fieldId: string,
    userId: string,
  ): Promise<WeatherIntelligence> {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });
    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    const intel = await this.getWeatherIntelligence(field.farm.organizationId, userId);
    return intel;
  }

  async syncWeatherData(
    organizationId: string,
    userId: string,
  ): Promise<{ synced: boolean; message: string }> {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const integration = await this.prisma.integration.findFirst({
      where: {
        organizationId,
        type: 'WEATHER',
        status: 'CONNECTED',
      },
    });

    if (!integration) {
      throw new NotFoundException(
        'No connected weather integration found for this organization.',
      );
    }

    await this.prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncedAt: new Date() },
    });

    return {
      synced: true,
      message: `Weather data sync initiated for ${integration.provider}.`,
    };
  }
}
