const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request(path: string, opts?: RequestInit): Promise<any> {
  const res = await fetch(`${API_BASE}/agriculture${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const agricultureApi = {
  getVegetationHealth: (fieldId: string, days?: number) =>
    request(`/vegetation-health/${fieldId}${days ? `?days=${days}` : ''}`),
  listVegetationHealth: (organizationId: string, fieldId?: string) =>
    request(`/vegetation-health/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}`),

  getCropRecommendations: (fieldId: string, body?: any) =>
    request('/crop-recommendation', {
      method: 'POST',
      body: JSON.stringify({ fieldId, ...body }),
    }),
  listCropRecommendations: (organizationId: string, fieldId?: string) =>
    request(`/crop-recommendation/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}`),

  getWeatherIntelligence: (fieldId: string) =>
    request(`/weather-intelligence/${fieldId}`),
  syncWeatherData: (organizationId: string) =>
    request(`/weather-intelligence/sync/${organizationId}`, { method: 'POST' }),

  getDiseaseDetection: (fieldId: string) =>
    request(`/disease-detection/${fieldId}`),
  listDiseaseDetection: (organizationId: string, fieldId?: string) =>
    request(`/disease-detection/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}`),

  getPestDetection: (fieldId: string) =>
    request(`/pest-detection/${fieldId}`),
  listPestDetection: (organizationId: string, fieldId?: string) =>
    request(`/pest-detection/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}`),

  getIrrigationRecommendation: (fieldId: string) =>
    request(`/irrigation-recommendation/${fieldId}`),
  listIrrigationRecommendations: (organizationId: string, fieldId?: string) =>
    request(`/irrigation-recommendation/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}`),

  explainPrediction: (predictionId: string) =>
    request(`/explainable-ai/explain/${predictionId}`),
  getAIInsightSummary: (fieldId: string) =>
    request(`/explainable-ai/insights/${fieldId}`),
  listExplainedPredictions: (organizationId: string, fieldId?: string, type?: string) =>
    request(`/explainable-ai/list?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${type ? `&type=${encodeURIComponent(type)}` : ''}`),

  getDecisionCenter: (organizationId: string) =>
    request(`/ai-decision-center?organizationId=${encodeURIComponent(organizationId)}`),
  getFieldDecisions: (fieldId: string) =>
    request(`/ai-decision-center/field/${fieldId}`),

  // ===== Farm Productivity =====

  getFarmProductivity: (farmId: string) =>
    request(`/farms/${farmId}/productivity`),
  getFieldProductivity: (fieldId: string) =>
    request(`/fields/${fieldId}/productivity`),
  getOrganizationProductivity: (organizationId: string) =>
    request(`/organizations/${organizationId}/productivity`),

  // ===== Planting Schedules =====

  createPlantingSchedule: (body: any) =>
    request('/planting-schedules', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listPlantingSchedules: (organizationId: string, farmId?: string, fieldId?: string, status?: string, startDate?: string, endDate?: string) =>
    request(`/planting-schedules?organizationId=${encodeURIComponent(organizationId)}${farmId ? `&farmId=${encodeURIComponent(farmId)}` : ''}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}`),
  getPlantingCalendar: (organizationId: string, startDate?: string, endDate?: string) =>
    request(`/planting-schedules/calendar?organizationId=${encodeURIComponent(organizationId)}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}`),
  getUpcomingPlantings: (organizationId: string, days?: number) =>
    request(`/planting-schedules/upcoming?organizationId=${encodeURIComponent(organizationId)}${days ? `&days=${days}` : ''}`),
  updatePlantingSchedule: (scheduleId: string, body: any) =>
    request(`/planting-schedules/${scheduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deletePlantingSchedule: (scheduleId: string) =>
    request(`/planting-schedules/${scheduleId}`, { method: 'DELETE' }),

  // ===== Inventory =====

  createInventoryItem: (body: any) =>
    request('/inventory/items', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listInventoryItems: (organizationId: string, fieldId?: string, category?: string, supplierId?: string, lowStockOnly?: boolean, page?: number, limit?: number) =>
    request(`/inventory/items?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${category ? `&category=${encodeURIComponent(category)}` : ''}${supplierId ? `&supplierId=${encodeURIComponent(supplierId)}` : ''}${lowStockOnly ? '&lowStockOnly=true' : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getInventoryItem: (itemId: string) =>
    request(`/inventory/items/${itemId}`),
  updateInventoryItem: (itemId: string, body: any) =>
    request(`/inventory/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteInventoryItem: (itemId: string) =>
    request(`/inventory/items/${itemId}`, { method: 'DELETE' }),
  createInventoryMovement: (body: any) =>
    request('/inventory/movements', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listInventoryMovements: (organizationId: string, inventoryItemId?: string, type?: string, startDate?: string, endDate?: string, page?: number, limit?: number) =>
    request(`/inventory/movements?organizationId=${encodeURIComponent(organizationId)}${inventoryItemId ? `&inventoryItemId=${encodeURIComponent(inventoryItemId)}` : ''}${type ? `&type=${encodeURIComponent(type)}` : ''}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getLowStockItems: (organizationId: string) =>
    request(`/inventory/low-stock?organizationId=${encodeURIComponent(organizationId)}`),
  getInventoryValuation: (organizationId: string) =>
    request(`/inventory/valuation?organizationId=${encodeURIComponent(organizationId)}`),

  // ===== Suppliers =====

  createSupplier: (body: any) =>
    request('/suppliers', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listSuppliers: (organizationId: string, status?: string, page?: number, limit?: number) =>
    request(`/suppliers?organizationId=${encodeURIComponent(organizationId)}${status ? `&status=${encodeURIComponent(status)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getSupplier: (supplierId: string) =>
    request(`/suppliers/${supplierId}`),
  updateSupplier: (supplierId: string, body: any) =>
    request(`/suppliers/${supplierId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteSupplier: (supplierId: string) =>
    request(`/suppliers/${supplierId}`, { method: 'DELETE' }),

  // ===== Purchase Orders =====

  createPurchaseOrder: (body: any) =>
    request('/purchase-orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listPurchaseOrders: (organizationId: string, supplierId?: string, status?: string, page?: number, limit?: number) =>
    request(`/purchase-orders?organizationId=${encodeURIComponent(organizationId)}${supplierId ? `&supplierId=${encodeURIComponent(supplierId)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getPurchaseOrder: (poId: string) =>
    request(`/purchase-orders/${poId}`),
  updatePurchaseOrder: (poId: string, body: any) =>
    request(`/purchase-orders/${poId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deletePurchaseOrder: (poId: string) =>
    request(`/purchase-orders/${poId}`, { method: 'DELETE' }),
  addPurchaseOrderItem: (poId: string, body: any) =>
    request(`/purchase-orders/${poId}/items`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  receivePurchaseOrder: (poId: string, body: any) =>
    request(`/purchase-orders/${poId}/receive`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  submitPurchaseOrder: (poId: string) =>
    request(`/purchase-orders/${poId}/submit`, { method: 'POST' }),
  approvePurchaseOrder: (poId: string) =>
    request(`/purchase-orders/${poId}/approve`, { method: 'POST' }),
  cancelPurchaseOrder: (poId: string) =>
    request(`/purchase-orders/${poId}/cancel`, { method: 'POST' }),
  getPurchaseOrderStats: (organizationId: string) =>
    request(`/purchase-orders/stats?organizationId=${encodeURIComponent(organizationId)}`),

  // ===== Work Orders =====

  createWorkOrder: (body: any) =>
    request('/work-orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listWorkOrders: (organizationId: string, fieldId?: string, status?: string, priority?: string, assignedToId?: string, page?: number, limit?: number) =>
    request(`/work-orders?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}${priority ? `&priority=${encodeURIComponent(priority)}` : ''}${assignedToId ? `&assignedToId=${encodeURIComponent(assignedToId)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getWorkOrder: (workOrderId: string) =>
    request(`/work-orders/${workOrderId}`),
  updateWorkOrder: (workOrderId: string, body: any) =>
    request(`/work-orders/${workOrderId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteWorkOrder: (workOrderId: string) =>
    request(`/work-orders/${workOrderId}`, { method: 'DELETE' }),
  getWorkOrderStats: (organizationId: string) =>
    request(`/work-orders/stats?organizationId=${encodeURIComponent(organizationId)}`),

  // ===== Traceability =====

  createTraceabilityBatch: (body: any) =>
    request('/traceability/batches', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listTraceabilityBatches: (organizationId: string, cropCycleId?: string, status?: string, startDate?: string, endDate?: string, page?: number, limit?: number) =>
    request(`/traceability/batches?organizationId=${encodeURIComponent(organizationId)}${cropCycleId ? `&cropCycleId=${encodeURIComponent(cropCycleId)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getTraceabilityBatch: (batchId: string) =>
    request(`/traceability/batches/${batchId}`),
  updateTraceabilityBatch: (batchId: string, body: any) =>
    request(`/traceability/batches/${batchId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteTraceabilityBatch: (batchId: string) =>
    request(`/traceability/batches/${batchId}`, { method: 'DELETE' }),
  addTraceabilityEvent: (batchId: string, body: any) =>
    request(`/traceability/batches/${batchId}/events`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listTraceabilityEvents: (batchId: string) =>
    request(`/traceability/batches/${batchId}/events`),
  getTraceabilityStats: (organizationId: string) =>
    request(`/traceability/stats?organizationId=${encodeURIComponent(organizationId)}`),

  // ===== Harvests =====

  createHarvest: (body: any) =>
    request('/harvests', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listHarvests: (organizationId: string, farmId?: string, fieldId?: string, cropCycleId?: string, qualityGrade?: string, startDate?: string, endDate?: string, page?: number, limit?: number) =>
    request(`/harvests?organizationId=${encodeURIComponent(organizationId)}${farmId ? `&farmId=${encodeURIComponent(farmId)}` : ''}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${cropCycleId ? `&cropCycleId=${encodeURIComponent(cropCycleId)}` : ''}${qualityGrade ? `&qualityGrade=${encodeURIComponent(qualityGrade)}` : ''}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getHarvest: (harvestId: string) =>
    request(`/harvests/${harvestId}`),
  updateHarvest: (harvestId: string, body: any) =>
    request(`/harvests/${harvestId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteHarvest: (harvestId: string) =>
    request(`/harvests/${harvestId}`, { method: 'DELETE' }),

  // ===== Model Versions =====

  createModelVersion: (body: any) =>
    request('/model-versions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listModelVersions: (name?: string, type?: string, isActive?: boolean) =>
    request(`/model-versions?name=${name ?? ''}&type=${type ?? ''}&isActive=${isActive ?? ''}`),
  getModelVersion: (id: string) =>
    request(`/model-versions/${id}`),
  updateModelVersion: (id: string, body: any) =>
    request(`/model-versions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteModelVersion: (id: string) =>
    request(`/model-versions/${id}`, { method: 'DELETE' }),
  activateModelVersion: (id: string) =>
    request(`/model-versions/${id}/activate`, { method: 'PUT' }),
  deactivateModelVersion: (id: string) =>
    request(`/model-versions/${id}/deactivate`, { method: 'PUT' }),

  // ===== Model Training =====

  startModelTraining: (body: any) =>
    request('/model-training/train', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getModelTrainingStatus: (trainingJobId: string) =>
    request(`/model-training/train/${encodeURIComponent(trainingJobId)}/status`),
  cancelModelTraining: (trainingJobId: string) =>
    request(`/model-training/train/${encodeURIComponent(trainingJobId)}/cancel`, { method: 'POST' }),
  deployModel: (body: any) =>
    request('/model-training/deploy', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  undeployModel: (deploymentId: string) =>
    request(`/model-training/deploy/${encodeURIComponent(deploymentId)}/undeploy`, { method: 'POST' }),
  getModelMetrics: (modelVersionId: string) =>
    request(`/model-training/models/${encodeURIComponent(modelVersionId)}/metrics`),

  // ===== AI Predictions =====

  createAIPrediction: (body: any) =>
    request('/ai-predictions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listAIPredictions: (organizationId: string, fieldId?: string, cropCycleId?: string, type?: string, status?: string, modelVersionId?: string, startDate?: string, endDate?: string, page?: number, limit?: number) =>
    request(`/ai-predictions?organizationId=${encodeURIComponent(organizationId)}${fieldId ? `&fieldId=${encodeURIComponent(fieldId)}` : ''}${cropCycleId ? `&cropCycleId=${encodeURIComponent(cropCycleId)}` : ''}${type ? `&type=${encodeURIComponent(type)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}${modelVersionId ? `&modelVersionId=${encodeURIComponent(modelVersionId)}` : ''}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ''}${endDate ? `&endDate=${encodeURIComponent(endDate)}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getAIPrediction: (predictionId: string) =>
    request(`/ai-predictions/${predictionId}`),
  updateAIPredictionResult: (predictionId: string, body: { result: any; confidence: number }) =>
    request(`/ai-predictions/${predictionId}/result`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  evaluateAIPrediction: (predictionId: string, body: { actualOutcome: any; evaluationScore: number }) =>
    request(`/ai-predictions/${predictionId}/evaluate`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteAIPrediction: (predictionId: string) =>
    request(`/ai-predictions/${predictionId}`, { method: 'DELETE' }),
  getAIPredictionStats: (organizationId: string) =>
    request(`/ai-predictions/stats?organizationId=${encodeURIComponent(organizationId)}`),

  // ===== Marketplace =====

  createMarketplaceListing: (body: any) =>
    request('/marketplace/listings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listMarketplaceListings: (organizationId?: string, category?: string, status?: string, search?: string, minPrice?: number, maxPrice?: number, page?: number, limit?: number) =>
    request(`/marketplace/listings?organizationId=${organizationId ?? ''}&category=${category ?? ''}&status=${status ?? ''}&search=${search ?? ''}${minPrice !== undefined ? `&minPrice=${minPrice}` : ''}${maxPrice !== undefined ? `&maxPrice=${maxPrice}` : ''}${page ? `&page=${page}` : ''}${limit ? `&limit=${limit}` : ''}`),
  getMarketplaceListing: (listingId: string) =>
    request(`/marketplace/listings/${listingId}`),
  updateMarketplaceListing: (listingId: string, body: any) =>
    request(`/marketplace/listings/${listingId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteMarketplaceListing: (listingId: string) =>
    request(`/marketplace/listings/${listingId}`, { method: 'DELETE' }),
  getMarketplaceStats: (organizationId: string) =>
    request(`/marketplace/stats?organizationId=${encodeURIComponent(organizationId)}`),
};
