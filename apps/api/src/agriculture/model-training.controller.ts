import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { ModelTrainingService } from './services/model-training.service.js';

@ApiTags('Agriculture - Model Training')
@Controller('agriculture/model-training')
@UseGuards(JwtAuthGuard)
export class ModelTrainingController {
  constructor(private readonly modelTraining: ModelTrainingService) {}

  @Post('train')
  @ApiOperation({ summary: 'Start model training' })
  async startTraining(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      modelVersionId: string;
      trainingData: { features: any[]; labels: any[] };
      hyperparameters?: { learningRate?: number; batchSize?: number; epochs?: number };
    },
  ) {
    return this.modelTraining.startTraining(body);
  }

  @Get('train/:trainingJobId/status')
  @ApiOperation({ summary: 'Get training job status' })
  async getTrainingStatus(@Param('trainingJobId') trainingJobId: string) {
    return this.modelTraining.getTrainingStatus(trainingJobId);
  }

  @Post('train/:trainingJobId/cancel')
  @ApiOperation({ summary: 'Cancel training job' })
  async cancelTraining(@Param('trainingJobId') trainingJobId: string) {
    return this.modelTraining.cancelTraining(trainingJobId);
  }

  @Post('deploy')
  @ApiOperation({ summary: 'Deploy a model version' })
  async deployModel(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      modelVersionId: string;
      environment: 'development' | 'staging' | 'production';
      endpointUrl?: string;
      apiKey?: string;
    },
  ) {
    return this.modelTraining.deployModel(body);
  }

  @Post('deploy/:deploymentId/undeploy')
  @ApiOperation({ summary: 'Undeploy a model' })
  async undeployModel(@Param('deploymentId') deploymentId: string) {
    return this.modelTraining.undeployModel(deploymentId);
  }

  @Get('models/:modelVersionId/metrics')
  @ApiOperation({ summary: 'Get model version metrics' })
  async getModelMetrics(@Param('modelVersionId') modelVersionId: string) {
    return this.modelTraining.getModelMetrics(modelVersionId);
  }
}
