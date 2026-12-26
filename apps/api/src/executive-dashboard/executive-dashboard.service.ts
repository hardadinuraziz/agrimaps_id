import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { ExecutiveDashboardType } from './executive-dashboard.dto.js';

@Injectable()
export class ExecutiveDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async getDashboard(
    organizationId: string,
    userId: string,
  ): Promise<ExecutiveDashboardType> {
    await this.verifyMembership(organizationId, userId);

    const [
      totalCustomers,
      activeCustomers,
      atRiskCustomers,
      churnedCustomers,
      averageHealthScore,
      churnRiskDistribution,
      engagementScoreDistribution,
      slaComplianceRate,
      totalSupportTickets,
      openSupportTickets,
      slaBreachCount,
      aiAnalysisCount,
      aiFallbackCount,
      totalIntegrations,
      connectedIntegrations,
      errorIntegrations,
      totalSuccessPlans,
      activeSuccessPlans,
      overdueTasks,
    ] = await Promise.all([
      this.getTotalCustomers(organizationId),
      this.getActiveCustomers(organizationId),
      this.getAtRiskCustomers(organizationId),
      this.getChurnedCustomers(organizationId),
      this.getAverageHealthScore(organizationId),
      this.getChurnRiskDistribution(organizationId),
      this.getEngagementScoreDistribution(organizationId),
      this.getSlaComplianceRate(organizationId),
      this.getTotalSupportTickets(organizationId),
      this.getOpenSupportTickets(organizationId),
      this.getSlaBreachCount(organizationId),
      this.getAiAnalysisCount(organizationId),
      this.getAiFallbackCount(organizationId),
      this.getTotalIntegrations(organizationId),
      this.getConnectedIntegrations(organizationId),
      this.getErrorIntegrations(organizationId),
      this.getTotalSuccessPlans(organizationId),
      this.getActiveSuccessPlans(organizationId),
      this.getOverdueTasks(organizationId),
    ]);

    return {
      organizationId,
      totalCustomers,
      activeCustomers,
      atRiskCustomers,
      churnedCustomers,
      averageHealthScore,
      churnRiskDistribution,
      engagementScoreDistribution,
      slaComplianceRate,
      totalSupportTickets,
      openSupportTickets,
      averageResponseTimeMinutes: 0,
      slaBreachCount,
      aiAnalysisCount,
      aiFallbackCount,
      totalIntegrations,
      connectedIntegrations,
      errorIntegrations,
      totalSuccessPlans,
      activeSuccessPlans,
      overdueTasks,
      generatedAt: new Date().toISOString(),
    };
  }

  private async getTotalCustomers(organizationId: string): Promise<number> {
    return this.prisma.customerLifecycle.count({ where: { organizationId } });
  }

  private async getActiveCustomers(organizationId: string): Promise<number> {
    return this.prisma.customerLifecycle.count({
      where: { organizationId, stage: 'ACTIVE' },
    });
  }

  private async getAtRiskCustomers(organizationId: string): Promise<number> {
    return this.prisma.customerIntelligenceSnapshot.count({
      where: {
        organizationId,
        intelligenceType: 'CHURN_RISK',
        level: { in: ['HIGH', 'CRITICAL'] },
      },
    });
  }

  private async getChurnedCustomers(organizationId: string): Promise<number> {
    return this.prisma.customerLifecycle.count({
      where: { organizationId, stage: 'CHURNED' },
    });
  }

  private async getAverageHealthScore(
    organizationId: string,
  ): Promise<number> {
    const scores = await this.prisma.customerHealthScore.findMany({
      where: { organizationId },
      select: { score: true },
      orderBy: { lastCalculatedAt: 'desc' },
    });
    if (scores.length === 0) return 0;
    const sum = scores.reduce((acc: number, s: { score: number | null }) => acc + (s.score ?? 0), 0);
    return Math.round(sum / scores.length);
  }

  private async getChurnRiskDistribution(
    organizationId: string,
  ): Promise<Record<string, number>> {
    const snapshots = await this.prisma.customerIntelligenceSnapshot.findMany({
      where: {
        organizationId,
        intelligenceType: 'CHURN_RISK',
      },
      select: { level: true },
    });
    const distribution: Record<string, number> = {};
    for (const s of snapshots) {
      const level = s.level as string;
      distribution[level] = (distribution[level] || 0) + 1;
    }
    return distribution;
  }

  private async getEngagementScoreDistribution(
    organizationId: string,
  ): Promise<Record<string, number>> {
    const snapshots = await this.prisma.customerIntelligenceSnapshot.findMany({
      where: {
        organizationId,
        intelligenceType: 'ENGAGEMENT_SCORE',
      },
      select: { level: true },
    });
    const distribution: Record<string, number> = {};
    for (const s of snapshots) {
      const level = s.level as string;
      distribution[level] = (distribution[level] || 0) + 1;
    }
    return distribution;
  }

  private async getSlaComplianceRate(organizationId: string): Promise<number> {
    const events = await this.prisma.slaEvent.findMany({
      where: { organizationId },
      select: { type: true },
    });
    if (events.length === 0) return 100;
    const resolvedWithin = events.filter(
      (e: { type: string }) => e.type === 'RESOLVED_WITHIN_SLA',
    ).length;
    return Math.round((resolvedWithin / events.length) * 100);
  }

  private async getTotalSupportTickets(
    organizationId: string,
  ): Promise<number> {
    return this.prisma.supportTicket.count({ where: { organizationId } });
  }

  private async getOpenSupportTickets(
    organizationId: string,
  ): Promise<number> {
    return this.prisma.supportTicket.count({
      where: { organizationId, status: { not: 'CLOSED' } },
    });
  }

  private async getSlaBreachCount(organizationId: string): Promise<number> {
    return this.prisma.slaEvent.count({
      where: { organizationId, type: 'BREACH' },
    });
  }

  private async getAiAnalysisCount(organizationId: string): Promise<number> {
    return this.prisma.supportAIAnalysis.count({ where: { organizationId } });
  }

  private async getAiFallbackCount(organizationId: string): Promise<number> {
    return this.prisma.supportAIAnalysis.count({
      where: { organizationId, status: 'FALLBACK' },
    });
  }

  private async getTotalIntegrations(organizationId: string): Promise<number> {
    return this.prisma.integration.count({ where: { organizationId } });
  }

  private async getConnectedIntegrations(
    organizationId: string,
  ): Promise<number> {
    return this.prisma.integration.count({
      where: { organizationId, status: 'CONNECTED' },
    });
  }

  private async getErrorIntegrations(
    organizationId: string,
  ): Promise<number> {
    return this.prisma.integration.count({
      where: { organizationId, status: 'ERROR' },
    });
  }

  private async getTotalSuccessPlans(organizationId: string): Promise<number> {
    return this.prisma.customerSuccessPlan.count({ where: { organizationId } });
  }

  private async getActiveSuccessPlans(
    organizationId: string,
  ): Promise<number> {
    return this.prisma.customerSuccessPlan.count({
      where: { organizationId, status: 'ACTIVE' },
    });
  }

  private async getOverdueTasks(organizationId: string): Promise<number> {
    const now = new Date();
    return this.prisma.customerSuccessTask.count({
      where: {
        organizationId,
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
        dueDate: { lt: now },
      },
    });
  }
}


