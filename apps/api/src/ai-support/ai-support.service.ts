import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  AnalyzeTicketDto,
  AIAnalysisType,
  TicketClassificationResult,
  TicketPriorityResult,
  TicketSummarizationResult,
  ResponseDraftResult,
  SentimentResult,
  SupportAIAnalysisStatusDto,
  TicketCategorySuggestionDto,
  TicketPrioritySuggestionDto,
  SentimentSignalDto,
} from './ai-support.dto.js';

const MODEL_VERSION = 'deterministic-v1';

@Injectable()
export class AIService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async analyzeTicket(
    ticketId: string,
    organizationId: string,
    userId: string,
    dto: AnalyzeTicketDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const results: AIAnalysisType[] = [];

    for (const analysisType of dto.analysisTypes) {
      // Check for existing analysis
      const existing = await this.prisma.supportAIAnalysis.findFirst({
        where: {
          ticketId,
          analysisType,
          organizationId,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (existing && !dto.forceRefresh) {
        results.push({
          id: existing.id,
          ticketId: existing.ticketId,
          analysisType: existing.analysisType,
          status: existing.status,
          result: existing.result as Record<string, unknown>,
          modelVersion: existing.modelVersion,
          confidence: existing.confidence,
          createdAt: existing.createdAt.toISOString(),
        });
        continue;
      }

      let result: any;
      let status: SupportAIAnalysisStatusDto;
      let confidence: number | null;
      let modelVersion: string;

      try {
        switch (analysisType) {
          case 'classification':
            result = this.classifyTicket(ticket);
            status = SupportAIAnalysisStatusDto.COMPLETED;
            confidence = result.confidence;
            modelVersion = MODEL_VERSION;
            break;
          case 'summarization':
            result = this.summarizeTicket(ticket);
            status = SupportAIAnalysisStatusDto.COMPLETED;
            confidence = result.confidence;
            modelVersion = MODEL_VERSION;
            break;
          case 'priority':
            result = this.suggestPriority(ticket);
            status = SupportAIAnalysisStatusDto.COMPLETED;
            confidence = result.confidence;
            modelVersion = MODEL_VERSION;
            break;
          case 'response_draft':
            result = this.draftResponse(ticket);
            status = SupportAIAnalysisStatusDto.COMPLETED;
            confidence = result.confidence;
            modelVersion = MODEL_VERSION;
            break;
          case 'sentiment':
            result = this.analyzeSentiment(ticket);
            status = SupportAIAnalysisStatusDto.COMPLETED;
            confidence = result.confidence;
            modelVersion = MODEL_VERSION;
            break;
          default:
            throw new Error(`Unknown analysis type: ${analysisType}`);
        }
      } catch (error) {
        // Deterministic fallback
        result = this.getFallbackResult(analysisType, ticket);
        status = SupportAIAnalysisStatusDto.FALLBACK;
        confidence = 30;
        modelVersion = MODEL_VERSION + '-fallback';
      }

      const analysis = await this.prisma.supportAIAnalysis.create({
        data: {
          ticketId,
          organizationId,
          analysisType,
          status,
          result,
          modelVersion,
          confidence,
        },
      });

      await this.audit.log(
        userId,
        `AI_ANALYSIS_${analysisType.toUpperCase()}`,
        'SupportAIAnalysis' as any,
        analysis.id,
        undefined,
        {
          ticketId,
          analysisType,
          status,
          confidence,
          modelVersion,
        },
      );

      results.push({
        id: analysis.id,
        ticketId: analysis.ticketId,
        analysisType: analysis.analysisType,
        status: analysis.status,
        result: analysis.result as Record<string, unknown>,
        modelVersion: analysis.modelVersion,
        confidence: analysis.confidence,
        createdAt: analysis.createdAt.toISOString(),
      });
    }

    return { ticketId, results };
  }

  private classifyTicket(ticket: any): TicketClassificationResult {
    const subject = ticket.subject.toLowerCase();
    const description = (ticket.description ?? '').toLowerCase();
    const text = `${subject} ${description}`;

    const reasoning: string[] = [];
    let category: TicketCategorySuggestionDto = TicketCategorySuggestionDto.GENERAL;
    let confidence = 40;

    const billingKeywords = ['invoice', 'payment', 'charge', 'refund', 'billing', 'subscription', 'pay'];
    const technicalKeywords = ['error', 'bug', 'crash', 'not working', 'broken', 'fail', 'technical', 'api'];
    const accessKeywords = ['login', 'password', 'access', 'permission', 'account', 'locked'];
    const featureKeywords = ['feature', 'request', 'enhancement', 'add', 'new', 'suggestion'];

    if (billingKeywords.some((k) => text.includes(k))) {
      category = TicketCategorySuggestionDto.BILLING;
      confidence = 80;
      reasoning.push('Billing-related keywords detected');
    } else if (technicalKeywords.some((k) => text.includes(k))) {
      category = TicketCategorySuggestionDto.TECHNICAL;
      confidence = 80;
      reasoning.push('Technical issue keywords detected');
    } else if (accessKeywords.some((k) => text.includes(k))) {
      category = TicketCategorySuggestionDto.ACCESS;
      confidence = 75;
      reasoning.push('Account/access-related keywords detected');
    } else if (featureKeywords.some((k) => text.includes(k))) {
      category = TicketCategorySuggestionDto.FEATURE_REQUEST;
      confidence = 70;
      reasoning.push('Feature request keywords detected');
    } else {
      reasoning.push('No specific category keywords detected, defaulting to GENERAL');
    }

    if (ticket.priority === 'CRITICAL' || ticket.priority === 'HIGH') {
      confidence = Math.min(95, confidence + 10);
      reasoning.push('Ticket priority suggests higher confidence classification');
    }

    return { suggestedCategory: category, confidence, reasoning };
  }

  private summarizeTicket(ticket: any): TicketSummarizationResult {
    const subject = ticket.subject;
    const description = ticket.description ?? '';
    const keyPoints: string[] = [];

    if (subject) keyPoints.push(`Subject: ${subject}`);
    if (description) {
      const sentences = description.split(/[.!?]+/).filter((s: string) => s.trim().length > 0);
      keyPoints.push(...sentences.slice(0, 3).map((s: string) => s.trim()));
    }

    const summary = keyPoints.length > 0 ? keyPoints.join('; ') : 'No description available.';
    const confidence = description.length > 50 ? 85 : 50;

    return { summary, keyPoints, confidence };
  }

  private suggestPriority(ticket: any): TicketPriorityResult {
    const reasoning: string[] = [];
    let priority: TicketPrioritySuggestionDto = TicketPrioritySuggestionDto.NORMAL;
    let confidence = 50;

    const text = `${ticket.subject} ${ticket.description ?? ''}`.toLowerCase();

    const criticalKeywords = ['urgent', 'critical', 'emergency', 'down', 'outage', 'broken', 'cannot access'];
    const highKeywords = ['important', 'high priority', 'asap', 'quickly', 'issue', 'problem'];

    if (criticalKeywords.some((k) => text.includes(k))) {
      priority = TicketPrioritySuggestionDto.CRITICAL;
      confidence = 85;
      reasoning.push('Critical urgency keywords detected');
    } else if (highKeywords.some((k) => text.includes(k))) {
      priority = TicketPrioritySuggestionDto.HIGH;
      confidence = 70;
      reasoning.push('High priority keywords detected');
    } else if (ticket.category === 'BUG_REPORT') {
      priority = TicketPrioritySuggestionDto.HIGH;
      confidence = 65;
      reasoning.push('Bug report suggests higher priority');
    } else {
      priority = TicketPrioritySuggestionDto.NORMAL;
      confidence = 60;
      reasoning.push('No urgency indicators detected, defaulting to NORMAL');
    }

    return { suggestedPriority: priority, confidence, reasoning };
  }

  private draftResponse(ticket: any): ResponseDraftResult {
    const subject = ticket.subject;
    const category = ticket.category;

    const acknowledgements: Record<string, string> = {
      TECHNICAL: 'Thank you for reporting this technical issue. Our engineering team is investigating.',
      BILLING: 'Thank you for contacting us about your billing inquiry. Our finance team will review your account.',
      ACCESS: 'Thank you for reaching out about your account access. Our support team will help you regain access.',
      FEATURE_REQUEST: 'Thank you for your feature request. Our product team reviews all suggestions.',
      BUG_REPORT: 'Thank you for reporting this bug. Our quality team will investigate and work on a fix.',
      GENERAL: 'Thank you for contacting support. We have received your inquiry and will respond shortly.',
    };

    const acknowledgement = acknowledgements[category] || acknowledgements.GENERAL;

    const draft = `Dear Customer,\n\n${acknowledgement}\n\nTicket Reference: ${ticket.ticketNumber}\nSubject: ${subject}\n\nOur team will review your request and get back to you as soon as possible.\n\nBest regards,\nAgriMap AI Support Team`;

    const suggestedReply = acknowledgement;

    return {
      draft,
      suggestedReply,
      confidence: 70,
      warning: 'This is an AI-generated draft. Please review and customize before sending to the customer.',
    };
  }

  private analyzeSentiment(ticket: any): SentimentResult {
    const text = `${ticket.subject} ${ticket.description ?? ''}`.toLowerCase();
    const indicators: string[] = [];
    let sentiment: SentimentSignalDto = SentimentSignalDto.NEUTRAL;
    let urgency: SentimentResult['urgency'] = 'MEDIUM';
    let confidence = 60;

    const negativeKeywords = ['angry', 'frustrated', 'disappointed', 'terrible', 'worst', 'unacceptable', 'broken'];
    const urgentKeywords = ['urgent', 'immediately', 'asap', 'emergency', 'critical', 'right now'];
    const positiveKeywords = ['thank', 'great', 'helpful', 'satisfied', 'appreciate'];

    const negativeCount = negativeKeywords.filter((k) => text.includes(k)).length;
    const urgentCount = urgentKeywords.filter((k) => text.includes(k)).length;
    const positiveCount = positiveKeywords.filter((k) => text.includes(k)).length;

    if (negativeCount > positiveCount && negativeCount > 0) {
      sentiment = SentimentSignalDto.NEGATIVE;
      confidence = 75;
      indicators.push('Negative sentiment language detected');
    } else if (positiveCount > negativeCount && positiveCount > 0) {
      sentiment = SentimentSignalDto.POSITIVE;
      confidence = 75;
      indicators.push('Positive sentiment language detected');
    } else {
      sentiment = SentimentSignalDto.NEUTRAL;
      confidence = 60;
      indicators.push('Neutral sentiment detected');
    }

    if (urgentCount > 0) {
      urgency = 'HIGH';
      confidence = Math.min(90, confidence + 15);
      indicators.push('Urgency keywords detected');
    } else if (ticket.priority === 'CRITICAL') {
      urgency = 'HIGH';
    } else if (ticket.priority === 'LOW') {
      urgency = 'LOW';
    }

    return { sentiment, urgency, confidence, indicators };
  }

  private getFallbackResult(analysisType: string, ticket: any): any {
    switch (analysisType) {
      case 'classification':
        return { suggestedCategory: 'GENERAL', confidence: 30, reasoning: ['Fallback: unable to classify, defaulting to GENERAL'] };
      case 'summarization':
        return { summary: ticket.subject || 'No summary available.', keyPoints: [], confidence: 30 };
      case 'priority':
        return { suggestedPriority: ticket.priority || 'NORMAL', confidence: 30, reasoning: ['Fallback: using existing ticket priority'] };
      case 'response_draft':
        return { draft: 'Thank you for contacting support. We will review your request.', suggestedReply: 'Thank you for contacting support.', confidence: 30, warning: 'AI-generated draft fallback - please review before sending.' };
      case 'sentiment':
        return { sentiment: 'NEUTRAL', urgency: 'MEDIUM', confidence: 30, indicators: ['Fallback: unable to analyze sentiment'] };
      default:
        return { confidence: 30, reasoning: ['Fallback result'] };
    }
  }

  async getAnalysisHistory(
    ticketId: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const analyses = await this.prisma.supportAIAnalysis.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'desc' },
    });

    return analyses.map((a: (typeof analyses)[number]) => ({
      id: a.id,
      analysisType: a.analysisType,
      status: a.status,
      result: a.result as Record<string, unknown>,
      modelVersion: a.modelVersion,
      confidence: a.confidence,
      createdAt: a.createdAt.toISOString(),
    }));
  }
}

