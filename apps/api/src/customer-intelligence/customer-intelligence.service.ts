import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CalculateIntelligenceDto,
  CustomerIntelligenceQueryDto,
  ChurnRiskFactors,
  EngagementScoreFactors,
  RecommendedAction,
} from './customer-intelligence.dto.js';

const MODEL_VERSION = 'deterministic-v1';

@Injectable()
export class CustomerIntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async calculateIntelligence(
    customerLifecycleId: string,
    organizationId: string,
    userId: string,
    dto: CalculateIntelligenceDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: customerLifecycleId },
      include: {
        customerHealthScore: {
          orderBy: { lastCalculatedAt: 'desc' },
          take: 1,
        },
        customerActivity: {
          orderBy: { activityDate: 'desc' },
          take: 10,
        },
        supportTicket: {
          where: { status: { not: 'CLOSED' } },
        },
        customerOnboarding: true,
      },
    });

    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const healthScore = lifecycle.customerHealthScore?.[0]?.score ?? null;
    const recentActivities = lifecycle.customerActivity;
    const openTickets = lifecycle.supportTicket;
    const onboarding = lifecycle.customerOnboarding;

    const daysSinceLastActivity = this.daysSince(
      recentActivities[0]?.activityDate ?? null,
    );
    const openCriticalTickets = openTickets.filter(
      (t: any) => t.priority === 'CRITICAL',
    ).length;
    const openHighTickets = openTickets.filter(
      (t: any) => t.priority === 'HIGH',
    ).length;

    // Get subscription status
    const subscription = await this.prisma.subscription.findFirst({
      where: { organizationId },
    });
    const subscriptionPastDue =
      subscription?.status === 'PAST_DUE' || subscription?.status === 'SUSPENDED';
    const subscriptionActive = subscription?.status === 'ACTIVE';

    // Calculate based on type
    let result: any;
    switch (dto.intelligenceType) {
      case 'CHURN_RISK':
        result = this.calculateChurnRisk(
          lifecycle,
          healthScore,
          daysSinceLastActivity,
          openCriticalTickets,
          openHighTickets,
          subscriptionPastDue,
          userId,
        );
        break;
      case 'ENGAGEMENT_SCORE':
        result = this.calculateEngagementScore(
          lifecycle,
          healthScore,
          daysSinceLastActivity,
          recentActivities.length,
          onboarding,
          subscriptionActive,
          userId,
        );
        break;
      case 'RENEWAL_RISK':
        result = this.calculateRenewalRisk(
          lifecycle,
          healthScore,
          daysSinceLastActivity,
          openCriticalTickets,
          openHighTickets,
          subscription,
          userId,
        );
        break;
      case 'GROWTH_OPPORTUNITY':
        result = this.calculateGrowthOpportunity(
          lifecycle,
          healthScore,
          daysSinceLastActivity,
          openTickets,
          onboarding,
          userId,
        );
        break;
    }

    await this.audit.log(
      userId,
      `CUSTOMER_INTELLIGENCE_${dto.intelligenceType}`,
      'CustomerIntelligenceSnapshot',
      result.id,
      undefined,
      { intelligenceType: dto.intelligenceType, score: result.score, level: result.level },
    );

    return result;
  }

  private async calculateChurnRisk(
    lifecycle: any,
    healthScore: number | null,
    daysSinceLastActivity: number | null,
    openCriticalTickets: number,
    openHighTickets: number,
    subscriptionPastDue: boolean,
    calculatedBy: string,
  ) {
    const factors: ChurnRiskFactors = {
      healthScore,
      daysSinceLastActivity,
      openCriticalTickets,
      openHighTickets,
      subscriptionPastDue,
      lifecycleStage: lifecycle.stage,
      churnRiskScore: 0,
      contributingFactors: [],
    };

    let score = 0;

    // Health score factors
    if (healthScore !== null) {
      if (healthScore < 50) {
        score += 30;
        factors.contributingFactors.push(
          `Low health score (${healthScore}/100) indicates high churn risk`,
        );
      } else if (healthScore < 80) {
        score += 15;
        factors.contributingFactors.push(
          `Moderate health score (${healthScore}/100) indicates some churn risk`,
        );
      }
    } else {
      score += 10;
      factors.contributingFactors.push('No health score available');
    }

    // Inactivity factors
    if (daysSinceLastActivity !== null) {
      if (daysSinceLastActivity >= 60) {
        score += 25;
        factors.contributingFactors.push(
          `No activity for ${daysSinceLastActivity} days (critical inactivity)`,
        );
      } else if (daysSinceLastActivity >= 30) {
        score += 15;
        factors.contributingFactors.push(
          `No activity for ${daysSinceLastActivity} days`,
        );
      }
    }

    // Support ticket factors
    if (openCriticalTickets > 0) {
      score += 20;
      factors.contributingFactors.push(
        `${openCriticalTickets} open critical support ticket(s)`,
      );
    }
    if (openHighTickets > 0) {
      score += 10;
      factors.contributingFactors.push(
        `${openHighTickets} open high priority support ticket(s)`,
      );
    }

    // Subscription factors
    if (subscriptionPastDue) {
      score += 20;
      factors.contributingFactors.push('Subscription is past due or suspended');
    }

    // Lifecycle stage factors
    if (lifecycle.stage === 'CHURNED') {
      score += 50;
      factors.contributingFactors.push('Customer already marked as CHURNED');
    } else if (lifecycle.stage === 'INACTIVE') {
      score += 30;
      factors.contributingFactors.push('Customer marked as INACTIVE');
    }

    score = Math.min(100, score);
    factors.churnRiskScore = score;

    const level = score >= 75 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 25 ? 'MEDIUM' : 'LOW';
    const confidence = healthScore !== null && daysSinceLastActivity !== null ? 85 : 60;

    const snapshot = await this.createSnapshot(
      lifecycle,
      'CHURN_RISK',
      level,
      score,
      confidence,
      factors,
      calculatedBy,
    );

    const riskAssessment = await this.createRiskAssessment(
      lifecycle,
      'churn',
      level,
      score,
      factors,
      this.generateChurnActions(score, factors),
    );

    return { snapshot, riskAssessment };
  }

  private async calculateEngagementScore(
    lifecycle: any,
    healthScore: number | null,
    daysSinceLastActivity: number | null,
    recentActivityCount: number,
    onboarding: any,
    subscriptionActive: boolean,
    calculatedBy: string,
  ) {
    const factors: EngagementScoreFactors = {
      daysSinceLastActivity,
      recentActivityCount,
      onboardingCompleted: onboarding?.status === 'COMPLETED',
      healthScore,
      subscriptionActive,
      engagementScore: 0,
      contributingFactors: [],
    };

    let score = 0;

    // Recent activity
    if (daysSinceLastActivity !== null) {
      if (daysSinceLastActivity <= 7) {
        score += 30;
        factors.contributingFactors.push('Active within last 7 days');
      } else if (daysSinceLastActivity <= 30) {
        score += 20;
        factors.contributingFactors.push('Active within last 30 days');
      } else if (daysSinceLastActivity <= 90) {
        score += 10;
        factors.contributingFactors.push('Active within last 90 days');
      }
    }

    // Activity frequency
    if (recentActivityCount >= 5) {
      score += 20;
      factors.contributingFactors.push('High activity frequency (5+ recent activities)');
    } else if (recentActivityCount >= 2) {
      score += 10;
      factors.contributingFactors.push('Moderate activity frequency (2+ recent activities)');
    }

    // Onboarding
    if (factors.onboardingCompleted) {
      score += 20;
      factors.contributingFactors.push('Onboarding completed');
    }

    // Health score
    if (healthScore !== null) {
      if (healthScore >= 80) {
        score += 10;
        factors.contributingFactors.push('Healthy customer (score >= 80)');
      } else if (healthScore >= 50) {
        score += 5;
        factors.contributingFactors.push('Moderate health (score >= 50)');
      }
    }

    // Subscription
    if (subscriptionActive) {
      score += 10;
      factors.contributingFactors.push('Active subscription');
    }

    score = Math.min(100, score);
    factors.engagementScore = score;

    const level = score >= 75 ? 'HIGH' : score >= 50 ? 'MEDIUM' : score >= 25 ? 'LOW' : 'CRITICAL';
    const confidence = daysSinceLastActivity !== null ? 80 : 50;

    const snapshot = await this.createSnapshot(
      lifecycle,
      'ENGAGEMENT_SCORE',
      level,
      score,
      confidence,
      factors,
      calculatedBy,
    );

    return { snapshot };
  }

  private async calculateRenewalRisk(
    lifecycle: any,
    healthScore: number | null,
    daysSinceLastActivity: number | null,
    openCriticalTickets: number,
    openHighTickets: number,
    subscription: any,
    calculatedBy: string,
  ) {
    let score = 0;
    const contributingFactors: string[] = [];

    // Subscription status
    if (!subscription) {
      score += 40;
      contributingFactors.push('No active subscription found');
    } else if (subscription.status === 'PAST_DUE' || subscription.status === 'SUSPENDED') {
      score += 35;
      contributingFactors.push('Subscription is past due or suspended');
    } else if (subscription.status === 'TRIAL') {
      score += 20;
      contributingFactors.push('Subscription is in trial period');
    } else if (subscription.status === 'CANCELLED') {
      score += 50;
      contributingFactors.push('Subscription has been cancelled');
    }

    // Health score
    if (healthScore !== null) {
      if (healthScore < 50) {
        score += 25;
        contributingFactors.push(`Low health score (${healthScore}/100)`);
      } else if (healthScore < 80) {
        score += 10;
        contributingFactors.push(`Moderate health score (${healthScore}/100)`);
      }
    }

    // Inactivity
    if (daysSinceLastActivity !== null && daysSinceLastActivity >= 30) {
      score += 15;
      contributingFactors.push(`No activity for ${daysSinceLastActivity} days`);
    }

    // Open critical tickets
    if (openCriticalTickets > 0) {
      score += 15;
      contributingFactors.push(`${openCriticalTickets} open critical ticket(s)`);
    }

    if (openHighTickets > 0) {
      score += 5;
      contributingFactors.push(`${openHighTickets} open high priority ticket(s)`);
    }

    score = Math.min(100, score);
    const level = score >= 75 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 25 ? 'MEDIUM' : 'LOW';
    const confidence = subscription ? 80 : 40;

    const factors = {
      healthScore,
      daysSinceLastActivity,
      openCriticalTickets,
      openHighTickets,
      subscriptionStatus: subscription?.status ?? null,
      renewalRiskScore: score,
      contributingFactors,
    };

    const snapshot = await this.createSnapshot(
      lifecycle,
      'RENEWAL_RISK',
      level,
      score,
      confidence,
      factors,
      calculatedBy,
    );

    const riskAssessment = await this.createRiskAssessment(
      lifecycle,
      'renewal',
      level,
      score,
      factors,
      this.generateRenewalActions(score, factors, subscription),
    );

    return { snapshot, riskAssessment };
  }

  private async calculateGrowthOpportunity(
    lifecycle: any,
    healthScore: number | null,
    daysSinceLastActivity: number | null,
    openTickets: any[],
    onboarding: any,
    calculatedBy: string,
  ) {
    let score = 0;
    const contributingFactors: string[] = [];

    // Healthy customers are growth opportunities
    if (healthScore !== null && healthScore >= 80) {
      score += 30;
      contributingFactors.push('Healthy customer (score >= 80) - expansion candidate');
    } else if (healthScore !== null && healthScore >= 50) {
      score += 15;
      contributingFactors.push('Moderately healthy customer');
    }

    // Active and engaged
    if (daysSinceLastActivity !== null && daysSinceLastActivity <= 30) {
      score += 20;
      contributingFactors.push('Recently active');
    }

    // Onboarded
    if (onboarding?.status === 'COMPLETED') {
      score += 20;
      contributingFactors.push('Onboarding completed');
    }

    // Low support burden
    if (openTickets.length === 0) {
      score += 15;
      contributingFactors.push('No open support tickets');
    } else if (openTickets.length <= 2) {
      score += 10;
      contributingFactors.push('Minimal support burden');
    }

    // Enterprise classification
    if (lifecycle.classification === 'ENTERPRISE') {
      score += 15;
      contributingFactors.push('Enterprise classification');
    }

    score = Math.min(100, score);
    const level = score >= 75 ? 'HIGH' : score >= 50 ? 'MEDIUM' : score >= 25 ? 'LOW' : 'CRITICAL';
    const confidence = healthScore !== null ? 75 : 50;

    const factors = {
      healthScore,
      daysSinceLastActivity,
      openTicketCount: openTickets.length,
      onboardingCompleted: onboarding?.status === 'COMPLETED',
      classification: lifecycle.classification,
      growthOpportunityScore: score,
      contributingFactors,
    };

    const snapshot = await this.createSnapshot(
      lifecycle,
      'GROWTH_OPPORTUNITY',
      level,
      score,
      confidence,
      factors,
      calculatedBy,
    );

    return { snapshot };
  }

  private createSnapshot(
    lifecycle: any,
    intelligenceType: string,
    level: string,
    score: number,
    confidence: number,
    factors: Record<string, unknown>,
    calculatedBy: string,
  ) {
    return this.prisma.customerIntelligenceSnapshot.create({
      data: {
        customerLifecycleId: lifecycle.id,
        organizationId: lifecycle.organizationId,
        intelligenceType: intelligenceType as any,
        level: level as any,
        score,
        confidence,
        factors,
        modelVersion: MODEL_VERSION,
        calculatedBy,
      },
    });
  }

  private createRiskAssessment(
    lifecycle: any,
    riskType: string,
    riskLevel: string,
    riskScore: number,
    factors: Record<string, unknown>,
    recommendedActions: string[],
  ) {
    return this.prisma.customerRiskAssessment.create({
      data: {
        customerLifecycleId: lifecycle.id,
        organizationId: lifecycle.organizationId,
        riskType,
        riskLevel: riskLevel as any,
        riskScore,
        factors,
        recommendedActions,
        assessedAt: new Date(),
      },
    });
  }

  private generateChurnActions(score: number, factors: ChurnRiskFactors): string[] {
    const actions: string[] = [];
    if (score >= 75) {
      actions.push('Schedule immediate executive intervention call');
      actions.push('Assign dedicated customer success manager');
    }
    if (factors.openCriticalTickets > 0) {
      actions.push('Escalate open critical support tickets to engineering');
    }
    if (factors.subscriptionPastDue) {
      actions.push('Contact billing team to resolve past due subscription');
    }
    if (factors.daysSinceLastActivity !== null && factors.daysSinceLastActivity >= 30) {
      actions.push('Reach out with re-engagement campaign');
    }
    if (actions.length === 0) {
      actions.push('Monitor customer health monthly');
    }
    return actions;
  }

  private generateRenewalActions(
    score: number,
    factors: Record<string, unknown>,
    subscription: any,
  ): string[] {
    const actions: string[] = [];
    if (score >= 75) {
      actions.push('Initiate renewal discussion immediately');
      actions.push('Prepare retention offer or discount');
    }
    const f = factors as Record<string, any>;
    if (f.subscriptionStatus === 'TRIAL') {
      actions.push('Convert trial to paid subscription before expiry');
    }
    if (f.openCriticalTickets > 0) {
      actions.push('Resolve critical issues before renewal conversation');
    }
    if (actions.length === 0) {
      actions.push('Send standard renewal reminder 30 days before expiry');
    }
    return actions;
  }

  private daysSince(date: Date | null): number | null {
    if (!date) return null;
    const ms = Date.now() - date.getTime();
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  }

  async listIntelligenceSnapshots(
    organizationId: string,
    userId: string,
    dto: CustomerIntelligenceQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.intelligenceType) {
      where.intelligenceType = dto.intelligenceType;
    }
    if (dto.level) {
      where.level = dto.level;
    }

    const [snapshots, total] = await Promise.all([
      this.prisma.customerIntelligenceSnapshot.findMany({
        where,
        orderBy: { calculatedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.customerIntelligenceSnapshot.count({ where }),
    ]);

    return {
      items: snapshots.map((s: any) => ({
        id: s.id,
        customerLifecycleId: s.customerLifecycleId,
        intelligenceType: s.intelligenceType,
        level: s.level,
        score: s.score,
        confidence: s.confidence,
        factors: s.factors as Record<string, unknown>,
        modelVersion: s.modelVersion,
        calculatedAt: s.calculatedAt.toISOString(),
        calculatedBy: s.calculatedBy,
      })),
      total,
      take,
      skip,
    };
  }

  async getAtRiskCustomers(
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const snapshots = await this.prisma.customerIntelligenceSnapshot.findMany({
      where: {
        organizationId,
        intelligenceType: 'CHURN_RISK',
        level: { in: ['HIGH', 'CRITICAL'] },
      },
      orderBy: { score: 'desc' },
    });

    return snapshots.map((s: any) => ({
      customerLifecycleId: s.customerLifecycleId,
      score: s.score,
      level: s.level,
      factors: s.factors as Record<string, unknown>,
      calculatedAt: s.calculatedAt.toISOString(),
    }));
  }
}
