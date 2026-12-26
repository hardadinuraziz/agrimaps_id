import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  Post,
  Put,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { FarmDigitalTwinService } from './services/farm-digital-twin.service.js';
import { CropVarietyService } from './services/crop-variety.service.js';
import { CropCycleService } from './services/crop-cycle.service.js';
import { FarmActivityService } from './services/farm-activity.service.js';
import { SatelliteObservationService } from './services/satellite-observation.service.js';
import { HarvestService } from './services/harvest.service.js';
import { AIPredictionService } from './services/ai-prediction.service.js';
import { SatelliteAnalyticsService } from './services/satellite-analytics.service.js';
import { ModelVersionService } from './services/model-version.service.js';
import { TraceabilityService } from './services/traceability.service.js';
import { ModelTrainingService } from './services/model-training.service.js';
import { ReportingService } from './services/reporting.service.js';
import { MarketplaceService } from './services/marketplace.service.js';
import { IntegrationService } from './services/integration.service.js';
import { VegetationHealthService } from './services/vegetation-health.service.js';
import { CropRecommendationService } from './services/crop-recommendation.service.js';
import { WeatherIntelligenceService } from './services/weather-intelligence.service.js';
import { DiseaseDetectionService } from './services/disease-detection.service.js';
import { PestDetectionService } from './services/pest-detection.service.js';
import { IrrigationRecommendationService } from './services/irrigation-recommendation.service.js';
import { ExplainableAIService } from './services/explainable-ai.service.js';
import { AIDecisionCenterService } from './services/ai-decision-center.service.js';
import { FarmProductivityService } from './services/farm-productivity.service.js';
import { PlantingScheduleService } from './services/planting-schedule.service.js';

@ApiTags('Agriculture')
@Controller('agriculture')
@UseGuards(JwtAuthGuard)
export class AgricultureController {
  constructor(
    private readonly farmTwin: FarmDigitalTwinService,
    private readonly cropVariety: CropVarietyService,
    private readonly cropCycle: CropCycleService,
    private readonly farmActivity: FarmActivityService,
    private readonly satelliteObservation: SatelliteObservationService,
    private readonly harvest: HarvestService,
    private readonly aiPrediction: AIPredictionService,
    private readonly satelliteAnalytics: SatelliteAnalyticsService,
    private readonly modelVersion: ModelVersionService,
    private readonly traceability: TraceabilityService,
    private readonly modelTraining: ModelTrainingService,
    private readonly reporting: ReportingService,
    private readonly marketplace: MarketplaceService,
    private readonly integration: IntegrationService,
    private readonly vegetationHealth: VegetationHealthService,
    private readonly cropRecommendation: CropRecommendationService,
    private readonly weatherIntelligence: WeatherIntelligenceService,
    private readonly diseaseDetection: DiseaseDetectionService,
    private readonly pestDetection: PestDetectionService,
    private readonly irrigationRecommendation: IrrigationRecommendationService,
    private readonly explainableAI: ExplainableAIService,
    private readonly aiDecisionCenter: AIDecisionCenterService,
    private readonly farmProductivity: FarmProductivityService,
    private readonly plantingSchedule: PlantingScheduleService,
  ) {}

  // ===== Farm Digital Twin =====

  @Get('farms/:farmId/overview')
  @ApiOperation({ summary: 'Get farm digital twin overview' })
  async getFarmOverview(
    @Req() request: AuthenticatedRequest,
    @Param('farmId') farmId: string,
  ) {
    return this.farmTwin.getFarmOverview(farmId, request.user.sub);
  }

  @Get('fields/:fieldId/overview')
  @ApiOperation({ summary: 'Get field digital twin overview' })
  async getFieldOverview(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.farmTwin.getFieldOverview(fieldId, request.user.sub);
  }

  // ===== Crop Categories =====

  @Post('crop-categories')
  @ApiOperation({ summary: 'Create a crop category' })
  @ApiBody({ schema: { type: 'object', properties: { name: { type: 'string' }, description: { type: 'string' }, organizationId: { type: 'string' } } } })
  async createCropCategory(
    @Req() request: AuthenticatedRequest,
    @Body() body: { name: string; description?: string; organizationId: string },
  ) {
    return this.cropVariety.createCropCategory(body, request.user.sub);
  }

  @Get('crop-categories')
  @ApiOperation({ summary: 'List crop categories for an organization' })
  async listCropCategories(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.cropVariety.listCropCategories(organizationId, request.user.sub);
  }

  @Put('crop-categories/:categoryId')
  @ApiOperation({ summary: 'Update a crop category' })
  async updateCropCategory(
    @Req() request: AuthenticatedRequest,
    @Param('categoryId') categoryId: string,
    @Body() body: { name?: string; description?: string },
  ) {
    return this.cropVariety.updateCropCategory(categoryId, body, request.user.sub);
  }

  @Delete('crop-categories/:categoryId')
  @ApiOperation({ summary: 'Delete a crop category' })
  async deleteCropCategory(
    @Req() request: AuthenticatedRequest,
    @Param('categoryId') categoryId: string,
  ) {
    return this.cropVariety.deleteCropCategory(categoryId, request.user.sub);
  }

  // ===== Crop Varieties =====

  @Post('crop-varieties')
  @ApiOperation({ summary: 'Create a crop variety' })
  async createCropVariety(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      name: string;
      categoryId: string;
      scientificName?: string;
      family?: string;
      season?: string;
      maturityDays?: number;
      optimalPhMin?: number;
      optimalPhMax?: number;
      waterRequirementMm?: number;
      description?: string;
      status?: string;
    },
  ) {
    return this.cropVariety.createCropVariety(body, request.user.sub);
  }

  @Get('crop-varieties')
  @ApiOperation({ summary: 'List crop varieties for an organization' })
  async listCropVarieties(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.cropVariety.listCropVarieties(organizationId, request.user.sub, categoryId);
  }

  @Put('crop-varieties/:varietyId')
  @ApiOperation({ summary: 'Update a crop variety' })
  async updateCropVariety(
    @Req() request: AuthenticatedRequest,
    @Param('varietyId') varietyId: string,
    @Body() body: {
      name?: string;
      categoryId?: string;
      scientificName?: string;
      family?: string;
      season?: string;
      maturityDays?: number;
      optimalPhMin?: number;
      optimalPhMax?: number;
      waterRequirementMm?: number;
      description?: string;
      status?: string;
    },
  ) {
    return this.cropVariety.updateCropVariety(varietyId, body, request.user.sub);
  }

  @Delete('crop-varieties/:varietyId')
  @ApiOperation({ summary: 'Delete a crop variety' })
  async deleteCropVariety(
    @Req() request: AuthenticatedRequest,
    @Param('varietyId') varietyId: string,
  ) {
    return this.cropVariety.deleteCropVariety(varietyId, request.user.sub);
  }

  // ===== Crop Cycles =====

  @Post('crop-cycles')
  @ApiOperation({ summary: 'Create a crop cycle' })
  async createCropCycle(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      farmId: string;
      fieldId: string;
      cropVarietyId?: string;
      name: string;
      plantingDate?: string;
      expectedHarvest?: string;
      status?: string;
      lifecycleStage?: string;
      areaHectares?: number;
      expectedYield?: number;
      yieldKg?: number;
      responsibleUserId?: string;
      notes?: string;
    },
  ) {
    return this.cropCycle.create(body, request.user.sub);
  }

  @Get('crop-cycles')
  @ApiOperation({ summary: 'List crop cycles' })
  async listCropCycles(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('status') status?: string,
  ) {
    return this.cropCycle.list(organizationId, request.user.sub, fieldId, status);
  }

  @Get('crop-cycles/:cycleId')
  @ApiOperation({ summary: 'Get a crop cycle by ID' })
  async getCropCycle(
    @Req() request: AuthenticatedRequest,
    @Param('cycleId') cycleId: string,
  ) {
    return this.cropCycle.getOne(cycleId, request.user.sub);
  }

  @Put('crop-cycles/:cycleId')
  @ApiOperation({ summary: 'Update a crop cycle' })
  async updateCropCycle(
    @Req() request: AuthenticatedRequest,
    @Param('cycleId') cycleId: string,
    @Body() body: {
      name?: string;
      cropVarietyId?: string;
      plantingDate?: string;
      expectedHarvest?: string;
      actualHarvest?: string;
      status?: string;
      lifecycleStage?: string;
      areaHectares?: number;
      expectedYield?: number;
      yieldKg?: number;
      responsibleUserId?: string;
      notes?: string;
    },
  ) {
    return this.cropCycle.update(cycleId, body, request.user.sub);
  }

  @Delete('crop-cycles/:cycleId')
  @ApiOperation({ summary: 'Delete a crop cycle' })
  async deleteCropCycle(
    @Req() request: AuthenticatedRequest,
    @Param('cycleId') cycleId: string,
  ) {
    return this.cropCycle.deleteCycle(cycleId, request.user.sub);
  }

  @Post('crop-cycles/:cycleId/lifecycle-stage')
  @ApiOperation({ summary: 'Transition crop cycle lifecycle stage' })
  async transitionLifecycleStage(
    @Req() request: AuthenticatedRequest,
    @Param('cycleId') cycleId: string,
    @Body() body: { lifecycleStage: string },
  ) {
    return this.cropCycle.transitionLifecycleStage(cycleId, body, request.user.sub);
  }

  @Get('crop-cycles/:cycleId/validate-transition')
  @ApiOperation({ summary: 'Validate a lifecycle stage transition' })
  async validateLifecycleTransition(
    @Req() request: AuthenticatedRequest,
    @Param('cycleId') cycleId: string,
    @Query('toStage') toStage: string,
  ) {
    const cycle = await this.cropCycle.getOne(cycleId, request.user.sub);
    const valid = await this.cropCycle.validateLifecycleTransition(
      cycle.lifecycleStage || 'LAND_PREPARATION',
      toStage,
    );
    return { valid, fromStage: cycle.lifecycleStage || 'LAND_PREPARATION', toStage };
  }

  // ===== Farm Activities =====

  @Post('farm-activities')
  @ApiOperation({ summary: 'Create a farm activity' })
  async createFarmActivity(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      farmId: string;
      fieldId?: string;
      cropCycleId?: string;
      category: string;
      activityDate: string;
      responsibleUserId: string;
      description?: string;
      inputMaterials?: any;
      quantity?: number;
      unit?: string;
      laborHours?: number;
      laborCost?: number;
      attachments?: any;
      evidenceUrl?: string;
    },
  ) {
    return this.farmActivity.create(body, request.user.sub);
  }

  @Get('farm-activities')
  @ApiOperation({ summary: 'List farm activities' })
  async listFarmActivities(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('farmId') farmId?: string,
    @Query('fieldId') fieldId?: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('category') category?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('responsibleUserId') responsibleUserId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.farmActivity.list({
      organizationId,
      farmId,
      fieldId,
      cropCycleId,
      category,
      startDate,
      endDate,
      responsibleUserId,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    }, request.user.sub);
  }

  @Get('farm-activities/:activityId')
  @ApiOperation({ summary: 'Get a farm activity by ID' })
  async getFarmActivity(
    @Req() request: AuthenticatedRequest,
    @Param('activityId') activityId: string,
  ) {
    return this.farmActivity.getOne(activityId, request.user.sub);
  }

  @Put('farm-activities/:activityId')
  @ApiOperation({ summary: 'Update a farm activity' })
  async updateFarmActivity(
    @Req() request: AuthenticatedRequest,
    @Param('activityId') activityId: string,
    @Body() body: {
      category?: string;
      activityDate?: string;
      description?: string;
      inputMaterials?: any;
      quantity?: number;
      unit?: string;
      laborHours?: number;
      laborCost?: number;
      attachments?: any;
      evidenceUrl?: string;
    },
  ) {
    return this.farmActivity.update(activityId, body, request.user.sub);
  }

  @Delete('farm-activities/:activityId')
  @ApiOperation({ summary: 'Delete a farm activity' })
  async deleteFarmActivity(
    @Req() request: AuthenticatedRequest,
    @Param('activityId') activityId: string,
  ) {
    return this.farmActivity.deleteActivity(activityId, request.user.sub);
  }

  // ===== Satellite Observations =====

  @Post('satellite-observations')
  @ApiOperation({ summary: 'Create a satellite observation' })
  async createSatelliteObservation(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      fieldId: string;
      source: string;
      observationType: string;
      captureDate: string;
      cloudCover?: number;
      ndvi?: number;
      evi?: number;
      imageUrl?: string;
      metadata?: any;
      status?: string;
    },
  ) {
    return this.satelliteObservation.create(body, request.user.sub);
  }

  @Get('satellite-observations')
  @ApiOperation({ summary: 'List satellite observations' })
  async listSatelliteObservations(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('source') source?: string,
    @Query('observationType') observationType?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.satelliteObservation.list({
      organizationId,
      fieldId,
      source,
      observationType,
      startDate,
      endDate,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    }, request.user.sub);
  }

  @Get('satellite-observations/:observationId')
  @ApiOperation({ summary: 'Get a satellite observation by ID' })
  async getSatelliteObservation(
    @Req() request: AuthenticatedRequest,
    @Param('observationId') observationId: string,
  ) {
    return this.satelliteObservation.getOne(observationId, request.user.sub);
  }

  @Put('satellite-observations/:observationId')
  @ApiOperation({ summary: 'Update a satellite observation' })
  async updateSatelliteObservation(
    @Req() request: AuthenticatedRequest,
    @Param('observationId') observationId: string,
    @Body() body: {
      source?: string;
      observationType?: string;
      captureDate?: string;
      cloudCover?: number;
      ndvi?: number;
      evi?: number;
      imageUrl?: string;
      metadata?: any;
      status?: string;
    },
  ) {
    return this.satelliteObservation.update(observationId, body, request.user.sub);
  }

  @Delete('satellite-observations/:observationId')
  @ApiOperation({ summary: 'Delete a satellite observation' })
  async deleteSatelliteObservation(
    @Req() request: AuthenticatedRequest,
    @Param('observationId') observationId: string,
  ) {
    return this.satelliteObservation.deleteObservation(observationId, request.user.sub);
  }

  // ===== Harvests =====

  @Post('harvests')
  @ApiOperation({ summary: 'Create a harvest record' })
  async createHarvest(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      farmId: string;
      fieldId: string;
      cropCycleId: string;
      harvestDate: string;
      harvestQuantity: number;
      unit: string;
      qualityGrade: string;
      rejectedQuantity?: number;
      acceptedQuantity?: number;
      batchCode?: string;
      responsibleUserId: string;
      evidenceUrl?: string;
    },
  ) {
    return this.harvest.create(body, request.user.sub);
  }

  @Get('harvests')
  @ApiOperation({ summary: 'List harvest records' })
  async listHarvests(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('farmId') farmId?: string,
    @Query('fieldId') fieldId?: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('qualityGrade') qualityGrade?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.harvest.list({
      organizationId,
      farmId,
      fieldId,
      cropCycleId,
      qualityGrade,
      startDate,
      endDate,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    }, request.user.sub);
  }

  @Get('harvests/:harvestId')
  @ApiOperation({ summary: 'Get a harvest record by ID' })
  async getHarvest(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
  ) {
    return this.harvest.getOne(harvestId, request.user.sub);
  }

  @Put('harvests/:harvestId')
  @ApiOperation({ summary: 'Update a harvest record' })
  async updateHarvest(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
    @Body() body: {
      harvestDate?: string;
      harvestQuantity?: number;
      unit?: string;
      qualityGrade?: string;
      rejectedQuantity?: number;
      acceptedQuantity?: number;
      batchCode?: string;
      evidenceUrl?: string;
    },
  ) {
    return this.harvest.update(harvestId, body, request.user.sub);
  }

  @Delete('harvests/:harvestId')
  @ApiOperation({ summary: 'Delete a harvest record' })
  async deleteHarvest(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
  ) {
    return this.harvest.deleteHarvest(harvestId, request.user.sub);
  }

  // ===== AI Predictions =====

  @Post('ai-predictions')
  @ApiOperation({ summary: 'Create an AI prediction request' })
  @ApiBody({ schema: { type: 'object', properties: { organizationId: { type: 'string' }, fieldId: { type: 'string' }, cropCycleId: { type: 'string' }, type: { type: 'string' }, inputData: { type: 'object' }, modelVersionId: { type: 'string' }, predictedAt: { type: 'string' }, notes: { type: 'string' } } } })
  async createAIPrediction(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      fieldId?: string;
      cropCycleId?: string;
      type: string;
      inputData?: any;
      modelVersionId?: string;
      predictedAt?: string;
      notes?: string;
    },
  ) {
    return this.aiPrediction.create(body, request.user.sub);
  }

  @Get('ai-predictions')
  @ApiOperation({ summary: 'List AI predictions' })
  async listAIPredictions(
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
    return this.aiPrediction.list({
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
    }, request.user.sub);
  }

  @Get('ai-predictions/stats')
  @ApiOperation({ summary: 'Get AI prediction statistics for an organization' })
  async getAIPredictionStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiPrediction.getStats(organizationId, request.user.sub);
  }

  @Get('ai-predictions/:predictionId')
  @ApiOperation({ summary: 'Get an AI prediction by ID' })
  async getAIPrediction(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
  ) {
    return this.aiPrediction.getOne(predictionId, request.user.sub);
  }

  @Put('ai-predictions/:predictionId/result')
  @ApiOperation({ summary: 'Update AI prediction result (marks as completed)' })
  @ApiBody({ schema: { type: 'object', properties: { result: { type: 'object' }, confidence: { type: 'number' } } } })
  async updateAIPredictionResult(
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

  @Put('ai-predictions/:predictionId/evaluate')
  @ApiOperation({ summary: 'Evaluate an AI prediction against actual outcome' })
  @ApiBody({ schema: { type: 'object', properties: { actualOutcome: { type: 'object' }, evaluationScore: { type: 'number' } } } })
  async evaluateAIPrediction(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
    @Body() body: { actualOutcome: any; evaluationScore: number },
  ) {
    return this.aiPrediction.evaluate(predictionId, body, request.user.sub);
  }

  @Delete('ai-predictions/:predictionId')
  @ApiOperation({ summary: 'Delete an AI prediction' })
  async deleteAIPrediction(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
  ) {
    return this.aiPrediction.deletePrediction(predictionId, request.user.sub);
  }

  // ===== Satellite Analytics =====

  @Get('satellite-analytics/ndvi-trend/:fieldId')
  @ApiOperation({ summary: 'Get NDVI trend for a field' })
  async getNDVITrend(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
    @Query('days') days?: string,
  ) {
    return this.satelliteAnalytics.getFieldNDVITrend(
      fieldId,
      request.user.sub,
      days ? parseInt(days, 10) : undefined,
    );
  }

  @Get('satellite-analytics/farm-summary')
  @ApiOperation({ summary: 'Get satellite NDVI summary for all fields in an organization' })
  async getFarmNDVISummary(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.satelliteAnalytics.getFarmNDVISummary(organizationId, request.user.sub);
  }

  @Get('satellite-analytics/ndvi-anomalies')
  @ApiOperation({ summary: 'Detect NDVI anomalies across an organization' })
  async detectNDVIAnomalies(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('threshold') threshold?: string,
  ) {
    return this.satelliteAnalytics.detectNDVIAnomalies(
      organizationId,
      request.user.sub,
      threshold ? parseFloat(threshold) : undefined,
    );
  }

  @Get('satellite-analytics/history')
  @ApiOperation({ summary: 'Get satellite observation history for an organization' })
  async getSatelliteObservationHistory(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.satelliteAnalytics.getSatelliteObservationHistory(
      organizationId,
      request.user.sub,
      fieldId,
    );
  }

  // ===== Model Versions =====

  @Post('model-versions')
  @ApiOperation({ summary: 'Create a model version' })
  @ApiBody({ schema: { type: 'object', properties: { name: { type: 'string' }, version: { type: 'string' }, type: { type: 'string' }, description: { type: 'string' }, isActive: { type: 'boolean' }, metrics: { type: 'object' }, trainedAt: { type: 'string' } } } })
  async createModelVersion(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      name: string;
      version: string;
      type: string;
      description?: string;
      isActive?: boolean;
      metrics?: any;
      trainedAt?: string;
    },
  ) {
    return this.modelVersion.create(body);
  }

  @Get('model-versions')
  @ApiOperation({ summary: 'List model versions' })
  async listModelVersions(
    @Req() request: AuthenticatedRequest,
    @Query('name') name?: string,
    @Query('type') type?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.modelVersion.list({
      name,
      type,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
    });
  }

  @Get('model-versions/:id')
  @ApiOperation({ summary: 'Get a model version by ID' })
  async getModelVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.modelVersion.getOne(id);
  }

  @Put('model-versions/:id')
  @ApiOperation({ summary: 'Update a model version' })
  async updateModelVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: {
      name?: string;
      version?: string;
      type?: string;
      description?: string;
      isActive?: boolean;
      metrics?: any;
      trainedAt?: string;
    },
  ) {
    return this.modelVersion.update(id, body);
  }

  @Delete('model-versions/:id')
  @ApiOperation({ summary: 'Delete a model version' })
  async deleteModelVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.modelVersion.delete(id);
  }

  @Put('model-versions/:id/activate')
  @ApiOperation({ summary: 'Activate a model version' })
  async activateModelVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.modelVersion.activate(id);
  }

  @Put('model-versions/:id/deactivate')
  @ApiOperation({ summary: 'Deactivate a model version' })
  async deactivateModelVersion(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.modelVersion.deactivate(id);
  }

  // ===== Model Training & Deployment =====

  @Post('model-training/start')
  @ApiOperation({ summary: 'Start model training job' })
  @ApiBody({ schema: { type: 'object', properties: { modelVersionId: { type: 'string' }, trainingData: { type: 'object' }, hyperparameters: { type: 'object' } } } })
  async startModelTraining(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      modelVersionId: string;
      trainingData: {
        features: any[];
        labels: any[];
      };
      hyperparameters?: {
        learningRate?: number;
        batchSize?: number;
        epochs?: number;
      };
    },
  ) {
    return this.modelTraining.startTraining(body);
  }

  @Get('model-training/status/:jobId')
  @ApiOperation({ summary: 'Get model training status' })
  async getTrainingStatus(
    @Req() request: AuthenticatedRequest,
    @Param('jobId') jobId: string,
  ) {
    return this.modelTraining.getTrainingStatus(jobId);
  }

  @Delete('model-training/cancel/:jobId')
  @ApiOperation({ summary: 'Cancel model training job' })
  async cancelTraining(
    @Req() request: AuthenticatedRequest,
    @Param('jobId') jobId: string,
  ) {
    return this.modelTraining.cancelTraining(jobId);
  }

  @Post('model-deployment/deploy')
  @ApiOperation({ summary: 'Deploy model to environment' })
  @ApiBody({ schema: { type: 'object', properties: { modelVersionId: { type: 'string' }, environment: { type: 'string' }, endpointUrl: { type: 'string' }, apiKey: { type: 'string' } } } })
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

  @Delete('model-deployment/undeploy/:deploymentId')
  @ApiOperation({ summary: 'Undeploy model' })
  async undeployModel(
    @Req() request: AuthenticatedRequest,
    @Param('deploymentId') deploymentId: string,
  ) {
    return this.modelTraining.undeployModel(deploymentId);
  }

  @Get('model-versions/:id/metrics')
  @ApiOperation({ summary: 'Get model metrics and performance' })
  async getModelMetrics(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.modelTraining.getModelMetrics(id);
  }

  // ===== Traceability =====

  @Post('traceability/batches')
  @ApiOperation({ summary: 'Create a traceability batch' })
  @ApiBody({ schema: { type: 'object', properties: { cropCycleId: { type: 'string' }, batchCode: { type: 'string' }, productName: { type: 'string' }, quantity: { type: 'number' }, unit: { type: 'string' }, status: { type: 'string' } } } })
  async createTraceabilityBatch(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      cropCycleId?: string;
      batchCode: string;
      productName: string;
      quantity?: number;
      unit?: string;
      status?: string;
    },
  ) {
    return this.traceability.createBatch(body, request.user.sub);
  }

  @Get('traceability/batches')
  @ApiOperation({ summary: 'List traceability batches' })
  async listTraceabilityBatches(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.traceability.listBatches({
      organizationId,
      cropCycleId,
      status,
      startDate,
      endDate,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    }, request.user.sub);
  }

  @Get('traceability/batches/stats')
  @ApiOperation({ summary: 'Get traceability statistics' })
  async getTraceabilityStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.traceability.getStats(organizationId, request.user.sub);
  }

  @Get('traceability/batches/:batchId')
  @ApiOperation({ summary: 'Get a traceability batch by ID' })
  async getTraceabilityBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.getBatch(batchId, request.user.sub);
  }

  @Put('traceability/batches/:batchId')
  @ApiOperation({ summary: 'Update a traceability batch' })
  async updateTraceabilityBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
    @Body() body: {
      cropCycleId?: string;
      batchCode?: string;
      productName?: string;
      quantity?: number;
      unit?: string;
      status?: string;
    },
  ) {
    return this.traceability.updateBatch(batchId, body, request.user.sub);
  }

  @Delete('traceability/batches/:batchId')
  @ApiOperation({ summary: 'Delete a traceability batch' })
  async deleteTraceabilityBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.deleteBatch(batchId, request.user.sub);
  }

  @Post('traceability/batches/:batchId/events')
  @ApiOperation({ summary: 'Add an event to a traceability batch' })
  @ApiBody({ schema: { type: 'object', properties: { eventType: { type: 'string' }, location: { type: 'string' }, actorId: { type: 'string' }, notes: { type: 'string' }, evidenceUrl: { type: 'string' }, metadata: { type: 'object' } } } })
  async addTraceabilityEvent(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
    @Body() body: {
      eventType: string;
      location?: string;
      actorId?: string;
      notes?: string;
      evidenceUrl?: string;
      metadata?: any;
    },
  ) {
    return this.traceability.addEvent(batchId, body, request.user.sub);
  }

  @Get('traceability/batches/:batchId/events')
  @ApiOperation({ summary: 'List events for a traceability batch' })
  async listTraceabilityEvents(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.listEvents(batchId, request.user.sub);
  }

  // ===== Reporting & Analytics =====

  @Post('reports/generate')
  @ApiOperation({ summary: 'Generate a report' })
  @ApiBody({ schema: { type: 'object', properties: { organizationId: { type: 'string' }, type: { type: 'string' }, parameters: { type: 'object' } } } })
  async generateReport(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      type: 'yield_analysis' | 'cost_analysis' | 'farm_performance' | 'satellite_summary' | 'harvest_summary';
      parameters?: {
        fieldId?: string;
        farmId?: string;
        startDate?: string;
        endDate?: string;
        cropCycleId?: string;
      };
    },
  ) {
    return this.reporting.generateReport(body, request.user.sub);
  }

  @Get('reports/types')
  @ApiOperation({ summary: 'List available report types' })
  async listReportTypes(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.reporting.listReports(organizationId, request.user.sub);
  }

  // ===== Marketplace =====

  @Post('marketplace/listings')
  @ApiOperation({ summary: 'Create a marketplace listing' })
  async createListing(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      sellerId: string;
      title: string;
      description?: string;
      category: string;
      quantity?: number;
      unit?: string;
      price: number;
      currency?: string;
      location?: string;
      latitude?: number;
      longitude?: number;
      status?: string;
      images?: any;
      metadata?: any;
    },
  ) {
    return this.marketplace.create(body, request.user.sub);
  }

  @Get('marketplace/listings')
  @ApiOperation({ summary: 'List marketplace listings with filters' })
  async listListings(
    @Query('organizationId') organizationId?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.marketplace.list({
      organizationId,
      category,
      status,
      search,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('marketplace/listings/stats')
  @ApiOperation({ summary: 'Get marketplace statistics' })
  async getMarketplaceStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.marketplace.getStats(organizationId, request.user.sub);
  }

  @Get('marketplace/listings/:listingId')
  @ApiOperation({ summary: 'Get a marketplace listing by ID' })
  async getListing(@Param('listingId') listingId: string) {
    return this.marketplace.getOne(listingId);
  }

  @Put('marketplace/listings/:listingId')
  @ApiOperation({ summary: 'Update a marketplace listing' })
  async updateListing(
    @Req() request: AuthenticatedRequest,
    @Param('listingId') listingId: string,
    @Body() body: {
      title?: string;
      description?: string;
      category?: string;
      quantity?: number;
      unit?: string;
      price?: number;
      currency?: string;
      location?: string;
      latitude?: number;
      longitude?: number;
      status?: string;
      images?: any;
      metadata?: any;
    },
  ) {
    return this.marketplace.update(listingId, body, request.user.sub);
  }

  @Delete('marketplace/listings/:listingId')
  @ApiOperation({ summary: 'Delete a marketplace listing' })
  async deleteListing(
    @Req() request: AuthenticatedRequest,
    @Param('listingId') listingId: string,
  ) {
    return this.marketplace.delete(listingId, request.user.sub);
  }

  // ===== Integrations =====

  @Post('integrations')
  @ApiOperation({ summary: 'Create an integration (weather, satellite, payment, etc.)' })
  async createIntegration(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      type: string;
      provider: string;
      config?: any;
      credentials?: any;
    },
  ) {
    return this.integration.create(body, request.user.sub);
  }

  @Get('integrations')
  @ApiOperation({ summary: 'List integrations for an organization' })
  async listIntegrations(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.integration.list(organizationId, request.user.sub);
  }

  @Get('integrations/catalog')
  @ApiOperation({ summary: 'Get the provider catalog for each integration type' })
  getProviderCatalog() {
    return this.integration.getProviderCatalog();
  }

  @Get('integrations/:integrationId')
  @ApiOperation({ summary: 'Get an integration by ID' })
  async getIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
  ) {
    return this.integration.getOne(integrationId, request.user.sub);
  }

  @Put('integrations/:integrationId')
  @ApiOperation({ summary: 'Update an integration config or status' })
  async updateIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
    @Body() body: { config?: any; credentials?: any; status?: string },
  ) {
    return this.integration.update(integrationId, body, request.user.sub);
  }

  @Post('integrations/:integrationId/connect')
  @ApiOperation({ summary: 'Connect an integration' })
  async connectIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
  ) {
    return this.integration.connect(integrationId, request.user.sub);
  }

  @Post('integrations/:integrationId/disconnect')
  @ApiOperation({ summary: 'Disconnect an integration' })
  async disconnectIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
  ) {
    return this.integration.disconnect(integrationId, request.user.sub);
  }

  @Post('integrations/:integrationId/sync')
  @ApiOperation({ summary: 'Trigger a sync for an integration' })
  async syncIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
  ) {
    return this.integration.sync(integrationId, request.user.sub);
  }

  @Delete('integrations/:integrationId')
  @ApiOperation({ summary: 'Delete an integration' })
  async deleteIntegration(
    @Req() request: AuthenticatedRequest,
    @Param('integrationId') integrationId: string,
  ) {
    return this.integration.delete(integrationId, request.user.sub);
  }

  // ===== Vegetation Health (NDVI) =====

  @Get('vegetation-health/:fieldId')
  @ApiOperation({ summary: 'Get vegetation health (NDVI) assessment for a field' })
  async getVegetationHealth(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.vegetationHealth.assessField(fieldId, request.user.sub);
  }

  @Get('vegetation-health/list')
  @ApiOperation({ summary: 'List vegetation health assessments for an organization' })
  async listVegetationHealth(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.vegetationHealth.listFieldAssessments(
      organizationId,
      request.user.sub,
      fieldId,
    );
  }

  // ===== Crop Recommendation =====

  @Post('crop-recommendation')
  @ApiOperation({ summary: 'Get crop recommendations for a field' })
  async getCropRecommendations(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      fieldId: string;
      soilPh?: number;
      soilMoisture?: number;
      nitrogen?: number;
      phosphorus?: number;
      potassium?: number;
      organicMatter?: number;
      season?: string;
      region?: string;
    },
  ) {
    return this.cropRecommendation.recommendCrops(body.fieldId, request.user.sub);
  }

  @Get('crop-recommendation/list')
  @ApiOperation({ summary: 'List crop recommendations for an organization' })
  async listCropRecommendations(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.cropRecommendation.listRecommendations(
      organizationId,
      request.user.sub,
      fieldId,
    );
  }

  // ===== Weather Intelligence =====

  @Get('weather-intelligence/:fieldId')
  @ApiOperation({ summary: 'Get weather intelligence and forecast for a field' })
  async getWeatherIntelligence(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.weatherIntelligence.getWeatherForField(fieldId, request.user.sub);
  }

  @Get('weather-intelligence/sync/:organizationId')
  @ApiOperation({ summary: 'Sync weather data for an organization' })
  async syncWeatherData(
    @Req() request: AuthenticatedRequest,
    @Param('organizationId') organizationId: string,
  ) {
    return this.weatherIntelligence.syncWeatherData(
      organizationId,
      request.user.sub,
    );
  }

  // ===== Disease Detection =====

  @Get('disease-detection/:fieldId')
  @ApiOperation({ summary: 'Detect disease risk for a field' })
  async getDiseaseDetection(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.diseaseDetection.assessDiseaseRisk(fieldId, request.user.sub);
  }

  @Get('disease-detection/list')
  @ApiOperation({ summary: 'List disease risk assessments for an organization' })
  async listDiseaseDetection(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.diseaseDetection.listDiseaseAssessments(
      organizationId,
      request.user.sub,
      fieldId,
    );
  }

  // ===== Pest Detection =====

  @Get('pest-detection/:fieldId')
  @ApiOperation({ summary: 'Detect pest risk for a field' })
  async getPestDetection(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.pestDetection.assessPestRisk(fieldId, request.user.sub);
  }

  @Get('pest-detection/list')
  @ApiOperation({ summary: 'List pest risk assessments for an organization' })
  async listPestDetection(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.pestDetection.listPestAssessments(organizationId, request.user.sub, fieldId);
  }

  // ===== Irrigation Recommendation =====

  @Get('irrigation-recommendation/:fieldId')
  @ApiOperation({ summary: 'Get irrigation recommendation for a field' })
  async getIrrigationRecommendation(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.irrigationRecommendation.recommendIrrigation(fieldId, request.user.sub);
  }

  @Get('irrigation-recommendation/list')
  @ApiOperation({ summary: 'List irrigation recommendations for an organization' })
  async listIrrigationRecommendations(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.irrigationRecommendation.listIrrigationRecommendations(organizationId, request.user.sub, fieldId);
  }

  // ===== Explainable AI =====

  @Get('explainable-ai/explain/:predictionId')
  @ApiOperation({ summary: 'Explain an AI prediction' })
  async explainPrediction(
    @Req() request: AuthenticatedRequest,
    @Param('predictionId') predictionId: string,
  ) {
    return this.explainableAI.explainPrediction(predictionId, request.user.sub);
  }

  @Get('explainable-ai/insights/:fieldId')
  @ApiOperation({ summary: 'Get AI insight summary for a field' })
  async getAIInsightSummary(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.explainableAI.getAIInsightSummary(fieldId, request.user.sub);
  }

  @Get('explainable-ai/list')
  @ApiOperation({ summary: 'List explained AI predictions for an organization' })
  async listExplainedPredictions(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('type') type?: string,
  ) {
    return this.explainableAI.listExplainedPredictions(organizationId, request.user.sub, fieldId, type);
  }

  // ===== AI Decision Center =====

  @Get('ai-decision-center')
  @ApiOperation({ summary: 'Get AI decision center summary for an organization' })
  async getDecisionCenter(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.aiDecisionCenter.getDecisionCenter(organizationId, request.user.sub);
  }

  @Get('ai-decision-center/field/:fieldId')
  @ApiOperation({ summary: 'Get AI decisions for a specific field' })
  async getFieldDecisions(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.aiDecisionCenter.getFieldDecisions(fieldId, request.user.sub);
  }

  // ===== Farm Productivity =====

  @Get('farms/:farmId/productivity')
  @ApiOperation({ summary: 'Get productivity metrics for a farm' })
  async getFarmProductivity(
    @Req() request: AuthenticatedRequest,
    @Param('farmId') farmId: string,
  ) {
    return this.farmProductivity.getFarmProductivity(
      farmId,
      request.user.sub,
    );
  }

  @Get('fields/:fieldId/productivity')
  @ApiOperation({ summary: 'Get productivity metrics for a field' })
  async getFieldProductivity(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.farmProductivity.getFieldProductivity(
      fieldId,
      request.user.sub,
    );
  }

  @Get('organizations/:organizationId/productivity')
  @ApiOperation({ summary: 'Get productivity summary for an organization' })
  async getOrganizationProductivity(
    @Req() request: AuthenticatedRequest,
    @Param('organizationId') organizationId: string,
  ) {
    return this.farmProductivity.getOrganizationProductivity(
      organizationId,
      request.user.sub,
    );
  }

  // ===== Planting Schedules =====

  @Post('planting-schedules')
  @ApiOperation({ summary: 'Create a planting schedule (crop cycle)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['organizationId', 'farmId', 'fieldId', 'plannedPlantingDate'],
      properties: {
        organizationId: { type: 'string' },
        farmId: { type: 'string' },
        fieldId: { type: 'string' },
        cropVarietyId: { type: 'string' },
        plannedPlantingDate: { type: 'string' },
        plannedHarvestDate: { type: 'string' },
        areaHectares: { type: 'number' },
        notes: { type: 'string' },
      },
    },
  })
  async createPlantingSchedule(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      farmId: string;
      fieldId: string;
      cropVarietyId?: string;
      plannedPlantingDate: string;
      plannedHarvestDate?: string;
      areaHectares?: number;
      notes?: string;
    },
  ) {
    return this.plantingSchedule.createSchedule(body, request.user.sub);
  }

  @Get('planting-schedules')
  @ApiOperation({ summary: 'List planting schedules for an organization' })
  async listPlantingSchedules(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('farmId') farmId?: string,
    @Query('fieldId') fieldId?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.plantingSchedule.getSchedules(
      { organizationId, farmId, fieldId, status, startDate, endDate },
      request.user.sub,
    );
  }

  @Get('planting-schedules/calendar')
  @ApiOperation({ summary: 'Get planting calendar view for an organization' })
  async getPlantingCalendar(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.plantingSchedule.getCalendarView(
      organizationId,
      request.user.sub,
      startDate,
      endDate,
    );
  }

  @Get('planting-schedules/upcoming')
  @ApiOperation({ summary: 'Get upcoming plantings within N days' })
  async getUpcomingPlantings(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('days') days?: string,
  ) {
    return this.plantingSchedule.getUpcomingPlantings(
      organizationId,
      request.user.sub,
      days ? parseInt(days, 10) : 30,
    );
  }

  @Patch('planting-schedules/:scheduleId')
  @ApiOperation({ summary: 'Update a planting schedule' })
  async updatePlantingSchedule(
    @Req() request: AuthenticatedRequest,
    @Param('scheduleId') scheduleId: string,
    @Body() body: {
      cropVarietyId?: string;
      plannedPlantingDate?: string;
      plannedHarvestDate?: string;
      actualPlantingDate?: string;
      actualHarvestDate?: string;
      areaHectares?: number;
      status?: string;
      notes?: string;
    },
  ) {
    return this.plantingSchedule.updateSchedule(
      scheduleId,
      body,
      request.user.sub,
    );
  }

  @Delete('planting-schedules/:scheduleId')
  @ApiOperation({ summary: 'Delete a planting schedule' })
  async deletePlantingSchedule(
    @Req() request: AuthenticatedRequest,
    @Param('scheduleId') scheduleId: string,
  ) {
    return this.plantingSchedule.deleteSchedule(scheduleId, request.user.sub);
  }
}
