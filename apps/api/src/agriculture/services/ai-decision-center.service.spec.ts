import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIDecisionCenterService } from './ai-decision-center.service.js';

describe('AIDecisionCenterService', () => {
  let service: AIDecisionCenterService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      field: { findMany: vi.fn(), findUnique: vi.fn() },
      aiPrediction: { findMany: vi.fn(), count: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new AIDecisionCenterService(prisma, access as never);
  });

  describe('getDecisionCenter', () => {
    it('returns decision center summary for an organization', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
      ]);
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1',
          fieldId: 'field_1',
          type: 'YIELD_FORECAST',
          status: 'COMPLETED',
          confidence: 0.85,
          result: { predictedYield: 5000 },
          inputData: {},
          modelVersionId: 'mv_1',
          createdAt: new Date('2024-01-10'),
          modelVersion: { name: 'YieldModel', version: '1.0' },
        },
        {
          id: 'pred_2',
          fieldId: 'field_1',
          type: 'DISEASE_RISK',
          status: 'ERROR',
          confidence: null,
          result: {},
          inputData: {},
          modelVersionId: null,
          createdAt: new Date('2024-01-09'),
          modelVersion: null,
        },
      ]);

      const result = await service.getDecisionCenter('org_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.organizationId).toBe('org_1');
      expect(result.totalInsights).toBe(2);
      expect(result.urgentCount).toBeGreaterThanOrEqual(0);
      expect(result.highCount).toBeGreaterThanOrEqual(0);
      expect(result.insights.length).toBeGreaterThan(0);
      expect(result.dataSources.length).toBeGreaterThan(0);
    });

    it('sorts insights by priority descending', async () => {
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
      ]);
      prisma.aiPrediction.findMany.mockResolvedValue([
        {
          id: 'pred_1', fieldId: 'field_1', type: 'YIELD_FORECAST',
          status: 'COMPLETED', confidence: 0.9, result: {}, inputData: {},
          modelVersionId: 'mv_1', createdAt: new Date('2024-01-10'),
          modelVersion: { name: 'M', version: '1' },
        },
        {
          id: 'pred_2', fieldId: 'field_1', type: 'DISEASE_RISK',
          status: 'ERROR', confidence: null, result: {}, inputData: {},
          modelVersionId: null, createdAt: new Date('2024-01-09'),
          modelVersion: null,
        },
      ]);

      const result = await service.getDecisionCenter('org_1', 'user_1');

      expect(result.insights[0].priority).toBe('URGENT');
    });
  });

  describe('getFieldDecisions', () => {
    it('returns field-specific decisions', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        farm: { organizationId: 'org_1' },
      });
      prisma.field.findMany.mockResolvedValue([
        { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
      ]);
      prisma.aiPrediction.findMany.mockResolvedValue([]);

      const result = await service.getFieldDecisions('field_1', 'user_1');

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.fieldName).toBe('North Field');
      expect(result.summary.total).toBe(0);
    });

    it('throws NotFoundException when field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(service.getFieldDecisions('field_1', 'user_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
