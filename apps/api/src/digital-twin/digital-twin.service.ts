import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { GisService } from '../gis/gis.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

type AnyModel = any;

@Injectable()
export class DigitalTwinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gis: GisService,
    private readonly access: OrganizationAccessService,
  ) {}

  // ===================== Terrain Elevation =====================

  async listTerrainElevation(
    organizationId: string,
    fieldId?: string,
  ) {
    return this.prisma.terrainElevation.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: [{ latitude: 'asc' }, { longitude: 'asc' }],
    });
  }

  async createTerrainElevation(
    organizationId: string,
    input: {
      fieldId?: string;
      longitude: number;
      latitude: number;
      elevationM: number;
      source: string;
      capturedAt?: string;
      createdBy: string;
    },
  ) {
    return this.prisma.terrainElevation.create({
      data: {
        organizationId,
        ...(input.fieldId ? { fieldId: input.fieldId } : {}),
        longitude: input.longitude,
        latitude: input.latitude,
        elevationM: input.elevationM,
        source: input.source,
        ...(input.capturedAt ? { capturedAt: new Date(input.capturedAt) } : {}),
        createdBy: input.createdBy,
      },
    });
  }

  // ===================== Soil Zones =====================

  async listSoilZones(organizationId: string, fieldId?: string) {
    return this.prisma.soilZone.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: { field: { select: { id: true, name: true, fieldCode: true } } },
    });
  }

  async getSoilZone(id: string, organizationId: string) {
    const zone = await this.prisma.soilZone.findUnique({ where: { id } });
    if (!zone) {
      throw new NotFoundException('Soil zone not found.');
    }
    if (zone.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return zone;
  }

  async createSoilZone(
    organizationId: string,
    input: {
      fieldId: string;
      zoneCode?: string;
      soilType?: string;
      phLevel?: number;
      organicMatter?: number;
      boundaryGeoJson?: string;
      areaHectares?: number;
      createdBy: string;
    },
    userId: string,
  ) {
    await this.access.requireMembership(input.fieldId, userId);
    return this.prisma.soilZone.create({
      data: {
        organizationId,
        fieldId: input.fieldId,
        zoneCode: input.zoneCode,
        soilType: input.soilType,
        phLevel: input.phLevel,
        organicMatter: input.organicMatter,
        boundaryGeoJson: input.boundaryGeoJson,
        areaHectares: input.areaHectares,
        createdBy: input.createdBy,
      },
    });
  }

  async updateSoilZone(
    id: string,
    organizationId: string,
    input: Partial<{
      zoneCode: string;
      soilType: string;
      phLevel: number;
      organicMatter: number;
      boundaryGeoJson: string;
      areaHectares: number;
    }>,
  ) {
    const existing = await this.prisma.soilZone.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Soil zone not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.soilZone.update({ where: { id }, data: input });
  }

  async removeSoilZone(id: string, organizationId: string) {
    const existing = await this.prisma.soilZone.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Soil zone not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.soilZone.delete({ where: { id } });
  }

  // ===================== Irrigation Zones =====================

  async listIrrigationZones(organizationId: string, fieldId?: string) {
    return this.prisma.irrigationZone.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: { field: { select: { id: true, name: true, fieldCode: true } } },
    });
  }

  async createIrrigationZone(
    organizationId: string,
    input: {
      fieldId: string;
      zoneCode?: string;
      irrigationType?: string;
      waterSource?: string;
      boundaryGeoJson?: string;
      areaHectares?: number;
      flowRateLps?: number;
      createdBy: string;
    },
    userId: string,
  ) {
    await this.access.requireMembership(input.fieldId, userId);
    return this.prisma.irrigationZone.create({
      data: {
        organizationId,
        fieldId: input.fieldId,
        zoneCode: input.zoneCode,
        irrigationType: input.irrigationType,
        waterSource: input.waterSource,
        boundaryGeoJson: input.boundaryGeoJson,
        areaHectares: input.areaHectares,
        flowRateLps: input.flowRateLps,
        createdBy: input.createdBy,
      },
    });
  }

  // ===================== Drainage Zones =====================

  async listDrainageZones(organizationId: string, fieldId?: string) {
    return this.prisma.drainageZone.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: { field: { select: { id: true, name: true, fieldCode: true } } },
    });
  }

  async createDrainageZone(
    organizationId: string,
    input: {
      fieldId: string;
      zoneCode?: string;
      drainageType?: string;
      boundaryGeoJson?: string;
      areaHectares?: number;
      slopePercent?: number;
      createdBy: string;
    },
    userId: string,
  ) {
    await this.access.requireMembership(input.fieldId, userId);
    return this.prisma.drainageZone.create({
      data: {
        organizationId,
        fieldId: input.fieldId,
        zoneCode: input.zoneCode,
        drainageType: input.drainageType,
        boundaryGeoJson: input.boundaryGeoJson,
        areaHectares: input.areaHectares,
        slopePercent: input.slopePercent,
        createdBy: input.createdBy,
      },
    });
  }

  // ===================== Infrastructure =====================

  async listInfrastructure(organizationId: string, fieldId?: string, farmId?: string) {
    return this.prisma.infrastructure.findMany({
      where: {
        organizationId,
        ...(fieldId ? { fieldId } : {}),
        ...(farmId ? { farmId } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        field: { select: { id: true, name: true, fieldCode: true } },
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async createInfrastructure(
    organizationId: string,
    input: {
      fieldId?: string;
      farmId?: string;
      elementType: string;
      name: string;
      description?: string;
      boundaryGeoJson?: string;
      centroidGeoJson?: string;
      createdBy: string;
    },
    userId: string,
  ) {
    if (input.fieldId) {
      await this.access.requireMembership(input.fieldId, userId);
    }
    if (input.farmId) {
      await this.access.requireMembership(input.farmId, userId);
    }
    return this.prisma.infrastructure.create({
      data: {
        organizationId,
        ...(input.fieldId ? { fieldId: input.fieldId } : {}),
        ...(input.farmId ? { farmId: input.farmId } : {}),
        elementType: input.elementType,
        name: input.name,
        description: input.description,
        boundaryGeoJson: input.boundaryGeoJson,
        centroidGeoJson: input.centroidGeoJson,
        createdBy: input.createdBy,
      },
    });
  }

  // ===================== Spatial Change Detection =====================

  async listChangeDetection(organizationId: string, fieldId?: string) {
    return this.prisma.spatialChangeDetection.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: { detectionDate: 'desc' },
      include: { field: { select: { id: true, name: true, fieldCode: true } } },
    });
  }

  async createChangeDetection(
    organizationId: string,
    input: {
      fieldId: string;
      changeType: string;
      detectionDate: string;
      beforeImageUrl?: string;
      afterImageUrl?: string;
      changeAreaHectares?: number;
      confidence?: number;
      description?: string;
      metadata?: Record<string, any>;
      createdBy: string;
    },
    userId: string,
  ) {
    await this.access.requireMembership(input.fieldId, userId);
    return this.prisma.spatialChangeDetection.create({
      data: {
        organizationId,
        fieldId: input.fieldId,
        changeType: input.changeType,
        detectionDate: new Date(input.detectionDate),
        beforeImageUrl: input.beforeImageUrl,
        afterImageUrl: input.afterImageUrl,
        changeAreaHectares: input.changeAreaHectares,
        confidence: input.confidence,
        description: input.description,
        metadata: input.metadata,
        createdBy: input.createdBy,
      },
    });
  }

  // ===================== Polygon Overlap Detection =====================

  async detectPolygonOverlaps(organizationId: string, fieldId?: string) {
    const fields = await this.prisma.field.findMany({
      where: { organizationId, ...(fieldId ? { id: fieldId } : {}) },
      select: { id: true, name: true, fieldCode: true, boundaryGeoJson: true },
    });

    const overlaps: Array<{
      fieldIdA: string;
      fieldIdB: string;
      fieldNameA: string;
      fieldNameB: string;
      overlapAreaHectares: number;
      overlapPercent: number;
      severity: string;
    }> = [];

    for (let i = 0; i < fields.length; i++) {
      for (let j = i + 1; j < fields.length; j++) {
        const fA = fields[i];
        const fB = fields[j];
        if (!fA.boundaryGeoJson || !fB.boundaryGeoJson) continue;

        let geoA: any;
        let geoB: any;
        try {
          geoA = JSON.parse(fA.boundaryGeoJson);
          geoB = JSON.parse(fB.boundaryGeoJson);
        } catch {
          continue;
        }

        const overlap = this.computePolygonOverlap(geoA, geoB);
        if (overlap.areaHectares > 0) {
          const percent = overlap.percent;
          let severity = 'LOW';
          if (percent > 50) severity = 'CRITICAL';
          else if (percent > 25) severity = 'HIGH';
          else if (percent > 10) severity = 'MEDIUM';

          overlaps.push({
            fieldIdA: fA.id,
            fieldIdB: fB.id,
            fieldNameA: fA.name,
            fieldNameB: fB.name,
            overlapAreaHectares: overlap.areaHectares,
            overlapPercent: percent,
            severity,
          });

          await this.prisma.polygonOverlap.create({
            data: {
              organizationId,
              fieldIdA: fA.id,
              fieldIdB: fB.id,
              overlapAreaHectares: overlap.areaHectares,
              overlapPercent: percent,
              severity,
              status: 'OPEN',
            },
          });
        }
      }
    }

    return overlaps;
  }

  async listPolygonOverlaps(organizationId: string) {
    return this.prisma.polygonOverlap.findMany({
      where: { organizationId },
      orderBy: { detectedAt: 'desc' },
      include: {
        fieldA: { select: { id: true, name: true, fieldCode: true } },
        fieldB: { select: { id: true, name: true, fieldCode: true } },
      },
    });
  }

  async resolvePolygonOverlap(
    id: string,
    organizationId: string,
    resolvedBy: string,
  ) {
    const overlap = await this.prisma.polygonOverlap.findUnique({
      where: { id },
    });
    if (!overlap) {
      throw new NotFoundException('Polygon overlap not found.');
    }
    if (overlap.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.polygonOverlap.update({
      where: { id },
      data: { status: 'RESOLVED', resolvedBy, resolvedAt: new Date() },
    });
  }

  // ===================== Simulations =====================

  async listSimulations(organizationId: string) {
    return this.prisma.digitalTwinSimulation.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        field: { select: { id: true, name: true, fieldCode: true } },
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async getSimulation(id: string, organizationId: string) {
    const sim = await this.prisma.digitalTwinSimulation.findUnique({
      where: { id },
    });
    if (!sim) {
      throw new NotFoundException('Simulation not found.');
    }
    if (sim.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return sim;
  }

  async createSimulation(
    organizationId: string,
    input: {
      fieldId?: string;
      farmId?: string;
      simulationType: string;
      inputParameters: Record<string, any>;
      assumptions: Record<string, any>;
      coordinateSystem?: string;
      accuracyNotes?: string;
      createdBy: string;
    },
    userId: string,
  ) {
    if (input.fieldId) {
      await this.access.requireMembership(input.fieldId, userId);
    }
    if (input.farmId) {
      await this.access.requireMembership(input.farmId, userId);
    }

    // Run the simulation synchronously and store results
    const results = this.runSimulation(
      input.simulationType,
      input.inputParameters,
      input.assumptions,
    );

    return this.prisma.digitalTwinSimulation.create({
      data: {
        organizationId,
        ...(input.fieldId ? { fieldId: input.fieldId } : {}),
        ...(input.farmId ? { farmId: input.farmId } : {}),
        simulationType: input.simulationType,
        status: results.status,
        inputParameters: input.inputParameters,
        results: results.output,
        assumptions: input.assumptions,
        coordinateSystem: input.coordinateSystem ?? 'EPSG:4326',
        accuracyNotes: input.accuracyNotes,
        executedAt: new Date(),
        executedBy: input.createdBy,
        createdBy: input.createdBy,
      },
    });
  }

  async approveSimulation(
    id: string,
    organizationId: string,
    approvedBy: string,
  ) {
    const sim = await this.prisma.digitalTwinSimulation.findUnique({
      where: { id },
    });
    if (!sim) {
      throw new NotFoundException('Simulation not found.');
    }
    if (sim.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (sim.status !== 'COMPLETED') {
      throw new ConflictException('Only completed simulations can be approved.');
    }
    return this.prisma.digitalTwinSimulation.update({
      where: { id },
      data: { status: 'APPROVED', approvedBy, approvedAt: new Date() },
    });
  }

  async rejectSimulation(
    id: string,
    organizationId: string,
    approvedBy: string,
    rejectionReason: string,
  ) {
    const sim = await this.prisma.digitalTwinSimulation.findUnique({
      where: { id },
    });
    if (!sim) {
      throw new NotFoundException('Simulation not found.');
    }
    if (sim.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.digitalTwinSimulation.update({
      where: { id },
      data: { status: 'REJECTED', approvedBy, rejectionReason },
    });
  }

  // ===================== Field History =====================

  async listFieldHistory(organizationId: string, fieldId?: string) {
    return this.prisma.fieldHistory.findMany({
      where: { organizationId, ...(fieldId ? { fieldId } : {}) },
      orderBy: { changedAt: 'desc' },
      take: 100,
      include: { field: { select: { id: true, name: true, fieldCode: true } } },
    });
  }

  async recordFieldHistory(
    organizationId: string,
    fieldId: string,
    changeType: string,
    oldValues: Record<string, any>,
    newValues: Record<string, any>,
    changedBy: string,
  ) {
    return this.prisma.fieldHistory.create({
      data: {
        organizationId,
        fieldId,
        changedBy,
        changeType,
        oldValues,
        newValues,
      },
    });
  }

  // ===================== Private: Polygon Overlap =====================

  private computePolygonOverlap(geoA: any, geoB: any) {
    const polyA = this.extractExteriorRing(geoA);
    const polyB = this.extractExteriorRing(geoB);
    if (!polyA || !polyB) {
      return { areaHectares: 0, percent: 0 };
    }

    const bboxA = this.boundingBox(polyA);
    const bboxB = this.boundingBox(polyB);
    if (!this.boxesOverlap(bboxA, bboxB)) {
      return { areaHectares: 0, percent: 0 };
    }

    const intersection = this.clipPolygon(polyA, polyB);
    if (!intersection || intersection.length < 4) {
      return { areaHectares: 0, percent: 0 };
    }

    const areaA = Math.abs(this.signedArea(polyA));
    const areaInter = Math.abs(this.signedArea(intersection));
    const areaSqMeters = areaInter;
    const areaHectares = areaSqMeters / 10000;
    const percent = areaA > 0 ? (areaInter / areaA) * 100 : 0;

    return { areaHectares: Math.round(areaHectares * 10000) / 10000, percent: Math.round(percent * 100) / 100 };
  }

  private extractExteriorRing(geo: any): number[][] | null {
    if (!geo || !geo.coordinates) return null;
    const coords = geo.type === 'Polygon' ? geo.coordinates[0] : geo.coordinates?.[0]?.[0];
    if (!coords || coords.length < 4) return null;
    return coords.map((c: any) => [Number(c[0]), Number(c[1])]);
  }

  private boundingBox(poly: number[][]) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of poly) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    return { minX, minY, maxX, maxY };
  }

  private boxesOverlap(a: any, b: any) {
    return a.maxX >= b.minX && a.minX <= b.maxX && a.maxY >= b.minY && a.minY <= b.maxY;
  }

  private signedArea(ring: number[][]) {
    let area = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[i + 1];
      area += x1 * y2 - x2 * y1;
    }
    return area / 2;
  }

  private isPointInPolygon(point: number[], poly: number[][]) {
    const [x, y] = point;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  private clipPolygon(subject: number[][], clip: number[][]): number[][] | null {
    let output = subject;
    for (let i = 0; i < clip.length; i++) {
      const cp1 = clip[i];
      const cp2 = clip[(i + 1) % clip.length];
      const input = output;
      output = [];
      if (input.length === 0) break;
      for (let j = 0; j < input.length; j++) {
        const cur = input[j];
        const prev = input[(j + input.length - 1) % input.length];
        if (this.isPointInPolygon(cur, clip)) {
          if (!this.isPointInPolygon(prev, clip)) {
            output.push(this.lineIntersect(cur, prev, cp1, cp2));
          }
          output.push(cur);
        } else if (this.isPointInPolygon(prev, clip)) {
          output.push(this.lineIntersect(cur, prev, cp1, cp2));
        }
      }
      if (output.length === 0) return null;
    }
    return output.length >= 3 ? output : null;
  }

  private lineIntersect(p1: number[], p2: number[], p3: number[], p4: number[]): number[] {
    const x1 = p1[0], y1 = p1[1], x2 = p2[0], y2 = p2[1];
    const x3 = p3[0], y3 = p3[1], x4 = p4[0], y4 = p4[1];
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-10) return p2;
    const px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / den;
    const py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / den;
    return [px, py];
  }

  // ===================== Private: Simulation Engine =====================

  private runSimulation(
    simulationType: string,
    params: Record<string, any>,
    assumptions: Record<string, any>,
  ) {
    const output: Record<string, any> = {};
    let status = 'COMPLETED';

    switch (simulationType) {
      case 'LAND_ALLOCATION': {
        const totalArea = Number(params.totalAreaHectares || 0);
        const crops = params.crops || [];
        let allocated = 0;
        const allocations = [];
        for (const crop of crops) {
          const pct = Number(crop.percentage || 0);
          const area = (totalArea * pct) / 100;
          allocated += area;
          allocations.push({
            crop: crop.name,
            percentage: pct,
            areaHectares: Math.round(area * 100) / 100,
          });
        }
        output.allocations = allocations;
        output.totalAllocatedHectares = Math.round(allocated * 100) / 100;
        output.remainingHectares = Math.round((totalArea - allocated) * 100) / 100;
        output.feasible = allocated <= totalArea;
        break;
      }
      case 'FERTILIZER_REQUIREMENT': {
        const area = Number(params.areaHectares || 0);
        const cropType = params.cropType || 'generic';
        const soilN = Number(params.soilNitrogen || 0);
        const soilP = Number(params.soilPhosphorus || 0);
        const soilK = Number(params.soilPotassium || 0);
        const targetN = Number(params.targetNitrogen || 120);
        const targetP = Number(params.targetPhosphorus || 60);
        const targetK = Number(params.targetPotassium || 60);
        const nNeeded = Math.max(0, targetN - soilN) * area;
        const pNeeded = Math.max(0, targetP - soilP) * area;
        const kNeeded = Math.max(0, targetK - soilK) * area;
        output.nitrogenKg = Math.round(nNeeded * 10) / 10;
        output.phosphorusKg = Math.round(pNeeded * 10) / 10;
        output.potassiumKg = Math.round(kNeeded * 10) / 10;
        output.totalFertilizerKg = Math.round((nNeeded + pNeeded + kNeeded) * 10) / 10;
        output.areaHectares = area;
        output.cropType = cropType;
        break;
      }
      case 'WATER_REQUIREMENT': {
        const area = Number(params.areaHectares || 0);
        const cropType = params.cropType || 'generic';
        const stage = params.growthStage || 'vegetative';
        const etc = Number(params.etoMmPerDay || 5);
        const kc = stage === 'initial' ? 0.4 : stage === 'vegetative' ? 0.7 : stage === 'flowering' ? 0.9 : 1.0;
        const waterMm = etc * kc;
        const waterM3 = waterMm * area * 10;
        output.waterMmPerDay = Math.round(waterMm * 10) / 10;
        output.waterM3PerDay = Math.round(waterM3 * 10) / 10;
        output.waterM3PerSeason = Math.round(waterM3 * 90 * 10) / 10;
        output.cropType = cropType;
        output.growthStage = stage;
        output.areaHectares = area;
        break;
      }
      case 'OPERATIONAL_COST': {
        const area = Number(params.areaHectares || 0);
        const activities = params.activities || [];
        let total = 0;
        const breakdown = [];
        for (const act of activities) {
          const costPerHa = Number(act.costPerHectare || 0);
          const pct = Number(act.percentageOfArea || 100);
          const actArea = (area * pct) / 100;
          const actCost = costPerHa * actArea;
          total += actCost;
          breakdown.push({
            activity: act.name,
            areaHectares: Math.round(actArea * 100) / 100,
            costPerHectare: costPerHa,
            totalCost: Math.round(actCost * 100) / 100,
          });
        }
        output.breakdown = breakdown;
        output.totalCost = Math.round(total * 100) / 100;
        output.currency = params.currency || 'IDR';
        output.areaHectares = area;
        break;
      }
      case 'EXPECTED_HARVEST': {
        const area = Number(params.areaHectares || 0);
        const cropType = params.cropType || 'generic';
        const yieldPerHa = Number(params.expectedYieldKgPerHa || 0);
        const qualityFactor = Number(params.qualityFactor || 1.0);
        const expectedYield = area * yieldPerHa * qualityFactor;
        output.expectedYieldKg = Math.round(expectedYield * 10) / 10;
        output.expectedYieldTons = Math.round((expectedYield / 1000) * 10) / 10;
        output.areaHectares = area;
        output.yieldKgPerHa = yieldPerHa;
        output.qualityFactor = qualityFactor;
        output.cropType = cropType;
        break;
      }
      default:
        status = 'FAILED';
        output.error = `Unknown simulation type: ${simulationType}`;
    }

    return { status, output };
  }
}
