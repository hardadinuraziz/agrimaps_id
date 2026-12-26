import {
  satelliteObservationRepository,
  aiPredictionRepository,
  cropCycleRepository,
  farmActivityRepository,
  harvestRepository,
} from './repositories';
import type {
  OfflineSatelliteObservation,
  OfflineAIPrediction,
  OfflineCropCycle,
  OfflineFarmActivity,
  OfflineHarvest,
  SatelliteObservationFormInput,
  AIPredictionFormInput,
  CropCycleFormInput,
  FarmActivityFormInput,
  HarvestFormInput,
} from '../types/offline';

/**
 * Satellite observation service.
 */
export async function getSatelliteObservations(
  organizationId: string,
): Promise<OfflineSatelliteObservation[]> {
  return satelliteObservationRepository.getAll(organizationId);
}

export async function getSatelliteObservationById(
  id: string,
): Promise<OfflineSatelliteObservation | null> {
  return satelliteObservationRepository.getById(id);
}

export async function createSatelliteObservation(
  input: SatelliteObservationFormInput,
  organizationId: string,
): Promise<string> {
  return satelliteObservationRepository.create(input, organizationId);
}

export async function markSatelliteObservationSynced(
  id: string,
  version: number,
): Promise<void> {
  await satelliteObservationRepository.markSynced(id, version);
}

/**
 * AI prediction service.
 */
export async function getAIPredictions(
  organizationId: string,
): Promise<OfflineAIPrediction[]> {
  return aiPredictionRepository.getAll(organizationId);
}

export async function getAIPredictionById(
  id: string,
): Promise<OfflineAIPrediction | null> {
  return aiPredictionRepository.getById(id);
}

export async function createAIPrediction(
  input: AIPredictionFormInput,
  organizationId: string,
): Promise<string> {
  return aiPredictionRepository.create(input, organizationId);
}

export async function markAIPredictionSynced(
  id: string,
  version: number,
): Promise<void> {
  await aiPredictionRepository.markSynced(id, version);
}

/**
 * Crop cycle service.
 */
export async function getCropCycles(
  organizationId: string,
): Promise<OfflineCropCycle[]> {
  return cropCycleRepository.getAll(organizationId);
}

export async function getCropCycleById(
  id: string,
): Promise<OfflineCropCycle | null> {
  return cropCycleRepository.getById(id);
}

export async function createCropCycle(
  input: CropCycleFormInput,
  organizationId: string,
): Promise<string> {
  return cropCycleRepository.create(input, organizationId);
}

export async function markCropCycleSynced(
  id: string,
  version: number,
): Promise<void> {
  await cropCycleRepository.markSynced(id, version);
}

/**
 * Farm activity service.
 */
export async function getFarmActivities(
  organizationId: string,
): Promise<OfflineFarmActivity[]> {
  return farmActivityRepository.getAll(organizationId);
}

export async function getFarmActivityById(
  id: string,
): Promise<OfflineFarmActivity | null> {
  return farmActivityRepository.getById(id);
}

export async function createFarmActivity(
  input: FarmActivityFormInput,
  organizationId: string,
): Promise<string> {
  return farmActivityRepository.create(input, organizationId);
}

export async function markFarmActivitySynced(
  id: string,
  version: number,
): Promise<void> {
  await farmActivityRepository.markSynced(id, version);
}

/**
 * Harvest service.
 */
export async function getHarvests(
  organizationId: string,
): Promise<OfflineHarvest[]> {
  return harvestRepository.getAll(organizationId);
}

export async function getHarvestById(
  id: string,
): Promise<OfflineHarvest | null> {
  return harvestRepository.getById(id);
}

export async function createHarvest(
  input: HarvestFormInput,
  organizationId: string,
): Promise<string> {
  return harvestRepository.create(input, organizationId);
}

export async function markHarvestSynced(
  id: string,
  version: number,
): Promise<void> {
  await harvestRepository.markSynced(id, version);
}
