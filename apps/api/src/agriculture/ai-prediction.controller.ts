import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { AIPredictionService } from './services/ai-prediction.service.js';

@ApiTags('Agriculture - AI Predictions')
@Controller('agriculture/ai-predictions')
@UseGuards(JwtAuthGuard)
export class AIPredictionController {
  constructor(private readonly aiPrediction: AIPredictionService) {}

  @Post()
  @ApiOperation({ summary: 'Create an AI prediction' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      fieldId?: string;
      cropCycleId?: string;
      type: string;
      inputData?: any;
      modelVersionId?: string;
      predictedAt?: string | Date;
      notes?: string;
    },
  ) {
    return this.aiPrediction.create(body, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List AI predictions' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('modelVersionId') modelVersionId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.aiPrediction.list(
      {
        organizationId,
        fieldId,
        cropCycleId,
        type,
        status,
        modelVersionId,
        startDate,
        endDate,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get(':predictionId')
  @ApiOperation({ summary: 'Get an AI prediction by ID' })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
  ) {
    return this.aiPrediction.getOne(predictionId, request.user.sub);
  }

  @Post(':predictionId/result')
  @ApiOperation({ summary: 'Update prediction result' })
  async updateResult(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
    @Body() body: { result: any; confidence: number },
  ) {
    return this.aiPrediction.updateResult(
      predictionId,
      body.result,
      body.confidence,
      request.user.sub,
    );
  }

  @Post(':predictionId/evaluate')
  @ApiOperation({ summary: 'Evaluate a prediction' })
  async evaluate(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
    @Body() body: { actualOutcome: any; evaluationScore: number },
  ) {
    return this.aiPrediction.evaluate(
      predictionId,
      body,
      request.user.sub,
    );
  }

  @Delete(':predictionId')
  @ApiOperation({ summary: 'Delete an AI prediction' })
  async deletePrediction(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
  ) {
    return this.aiPrediction.deletePrediction(predictionId, request.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get AI prediction statistics' })
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiPrediction.getStats(organizationId, request.user.sub);
  }
}
