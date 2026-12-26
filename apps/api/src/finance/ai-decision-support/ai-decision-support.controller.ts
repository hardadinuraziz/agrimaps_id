import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Req,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import type { AIPredictionStatus, AIPredictionType } from './ai-decision-support.dto.js';
import { AIDecisionSupportService } from './ai-decision-support.service.js';

@Controller('finance/ai-decision')
@UseGuards(JwtAuthGuard)
export class AIDecisionSupportController {
  constructor(
    private readonly aiDecision: AIDecisionSupportService,
  ) {}

  @Post('predictions')
  async createPrediction(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      fieldId?: string;
      cropCycleId?: string;
      type: string;
      inputData?: Record<string, unknown>;
      modelVersionId?: string;
      predictedAt?: string;
      notes?: string;
    },
  ) {
    return this.aiDecision.createPrediction(
      body.organizationId,
      request.user.sub,
      {
        fieldId: body.fieldId,
        cropCycleId: body.cropCycleId,
        type: body.type as AIPredictionType,
        inputData: body.inputData,
        modelVersionId: body.modelVersionId,
        predictedAt: body.predictedAt,
        notes: body.notes,
      },
    );
  }

  @Get('predictions')
  async listPredictions(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      fieldId?: string;
      cropCycleId?: string;
      type?: string;
      status?: string;
      modelVersionId?: string;
      startDate?: string;
      endDate?: string;
      page?: string;
      limit?: string;
    },
  ) {
    return this.aiDecision.listPredictions(
      query.organizationId,
      request.user.sub,
      {
        fieldId: query.fieldId,
        cropCycleId: query.cropCycleId,
        type: query.type as AIPredictionType | undefined,
        status: query.status as AIPredictionStatus | undefined,
        modelVersionId: query.modelVersionId,
        startDate: query.startDate,
        endDate: query.endDate,
        page: query.page ? Number(query.page) : undefined,
        limit: query.limit ? Number(query.limit) : undefined,
      },
    );
  }

  @Get('predictions/:id')
  async getPrediction(
    @Req() request: AuthenticatedRequest,
    @Param('id') predictionId: string,
  ) {
    return this.aiDecision.getPrediction(predictionId, request.user.sub);
  }

  @Post('predictions/:id/result')
  async updatePredictionResult(
    @Req() request: AuthenticatedRequest,
    @Param('id') predictionId: string,
    @Body() body: {
      result: Record<string, unknown>;
      confidence: number;
    },
  ) {
    return this.aiDecision.updatePredictionResult(
      predictionId,
      request.user.sub,
      {
        result: body.result,
        confidence: body.confidence,
      },
    );
  }

  @Post('predictions/:id/evaluate')
  async evaluatePrediction(
    @Req() request: AuthenticatedRequest,
    @Param('id') predictionId: string,
    @Body() body: {
      actualOutcome: Record<string, unknown>;
      evaluationScore: number;
    },
  ) {
    return this.aiDecision.evaluatePrediction(
      predictionId,
      request.user.sub,
      {
        actualOutcome: body.actualOutcome,
        evaluationScore: body.evaluationScore,
      },
    );
  }

  @Delete('predictions/:id')
  async deletePrediction(
    @Req() request: AuthenticatedRequest,
    @Param('id') predictionId: string,
  ) {
    await this.aiDecision.deletePrediction(predictionId, request.user.sub);
    return { success: true };
  }

  @Get('stats')
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiDecision.getStats(organizationId, request.user.sub);
  }

  @Get('decision-center')
  async getDecisionCenter(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiDecision.getDecisionCenter(organizationId, request.user.sub);
  }

  @Get('decision-center/field/:fieldId')
  async getFieldDecisions(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.aiDecision.getFieldDecisions(fieldId, request.user.sub);
  }

  @Get('overview')
  async getAIDecisionOverview(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiDecision.getAIDecisionOverview(organizationId, request.user.sub);
  }
}
