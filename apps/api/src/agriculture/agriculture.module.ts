import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AgricultureController } from './agriculture.controller.js';
import { InventoryController } from './inventory.controller.js';
import { PurchaseOrderController } from './purchase-order.controller.js';
import { SupplierController } from './supplier.controller.js';
import { WorkOrderController } from './work-order.controller.js';
import { TraceabilityController } from './traceability.controller.js';
import { HarvestController } from './harvest.controller.js';
import { ModelVersionController } from './model-version.controller.js';
import { ModelTrainingController } from './model-training.controller.js';
import { AIPredictionController } from './ai-prediction.controller.js';
import { MarketplaceController } from './marketplace.controller.js';
import { FarmDigitalTwinService } from './services/farm-digital-twin.service.js';
import { CropVarietyService } from './services/crop-variety.service.js';
import { CropCycleService } from './services/crop-cycle.service.js';
import { FarmActivityService } from './services/farm-activity.service.js';
import { SatelliteObservationService } from './services/satellite-observation.service.js';
import { HarvestService } from './services/harvest.service.js';
import { InventoryService } from './services/inventory.service.js';
import { WorkOrderService } from './services/work-order.service.js';
import { SupplierService } from './services/supplier.service.js';
import { PurchaseOrderService } from './services/purchase-order.service.js';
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
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [
    AgricultureController,
    InventoryController,
    PurchaseOrderController,
    SupplierController,
    WorkOrderController,
    TraceabilityController,
    HarvestController,
    ModelVersionController,
    ModelTrainingController,
    AIPredictionController,
    MarketplaceController,
  ],
  providers: [
    FarmDigitalTwinService,
    CropVarietyService,
    CropCycleService,
    FarmActivityService,
    SatelliteObservationService,
    HarvestService,
    InventoryService,
    WorkOrderService,
    SupplierService,
    PurchaseOrderService,
    AIPredictionService,
    SatelliteAnalyticsService,
    ModelVersionService,
    TraceabilityService,
    ModelTrainingService,
    ReportingService,
    MarketplaceService,
    IntegrationService,
    VegetationHealthService,
    CropRecommendationService,
    WeatherIntelligenceService,
    DiseaseDetectionService,
    PestDetectionService,
    IrrigationRecommendationService,
    ExplainableAIService,
    AIDecisionCenterService,
    FarmProductivityService,
    PlantingScheduleService,
    OrganizationAccessService,
  ],
  exports: [
    FarmDigitalTwinService,
    CropVarietyService,
    CropCycleService,
    FarmActivityService,
    SatelliteObservationService,
    HarvestService,
    InventoryService,
    WorkOrderService,
    SupplierService,
    PurchaseOrderService,
    AIPredictionService,
    SatelliteAnalyticsService,
    ModelVersionService,
    TraceabilityService,
    ModelTrainingService,
    ReportingService,
    MarketplaceService,
    IntegrationService,
    VegetationHealthService,
    CropRecommendationService,
    WeatherIntelligenceService,
    DiseaseDetectionService,
    PestDetectionService,
    IrrigationRecommendationService,
    ExplainableAIService,
    AIDecisionCenterService,
    FarmProductivityService,
    PlantingScheduleService,
    OrganizationAccessService,
  ],
})
export class AgricultureModule {}
