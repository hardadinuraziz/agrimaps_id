import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlantingScheduleService } from './planting-schedule.service.js';

describe('PlantingScheduleService', () => {
  let service: PlantingScheduleService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      farm: { findUnique: vi.fn() },
      field: { findUnique: vi.fn() },
      cropVariety: { findUnique: vi.fn() },
      cropCycle: { create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new PlantingScheduleService(prisma, access as never);
  });

  describe('createSchedule', () => {
    it('creates a planting schedule with crop variety and computed harvest date', async () => {
      prisma.farm.findUnique.mockResolvedValue({
        id: 'farm_1',
        organizationId: 'org_1',
      });
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        farmId: 'farm_1',
      });
      prisma.cropVariety.findUnique.mockResolvedValue({
        id: 'variety_1',
        name: 'Rice',
        maturityDays: 120,
      });
      prisma.cropCycle.create.mockResolvedValue({
        id: 'cycle_1',
        organizationId: 'org_1',
        farmId: 'farm_1',
        fieldId: 'field_1',
        cropVarietyId: 'variety_1',
        name: 'Rice - 2024-01-15',
        plantingDate: new Date('2024-01-15'),
        expectedHarvest: new Date('2024-05-15'),
        status: 'PLANNED',
        lifecycleStage: 'LAND_PREPARATION',
        areaHectares: 10,
        notes: null,
        field: { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
        farm: { id: 'farm_1', name: 'North Farm' },
        cropVariety: { id: 'variety_1', name: 'Rice' },
      });

      const result = await service.createSchedule(
        {
          organizationId: 'org_1',
          farmId: 'farm_1',
          fieldId: 'field_1',
          cropVarietyId: 'variety_1',
          plannedPlantingDate: '2024-01-15',
          areaHectares: 10,
        },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.fieldId).toBe('field_1');
      expect(result.cropVarietyName).toBe('Rice');
      expect(result.status).toBe('PLANNED');
    });

    it('throws NotFoundException when farm does not belong to organization', async () => {
      prisma.farm.findUnique.mockResolvedValue({
        id: 'farm_1',
        organizationId: 'org_2',
      });

      await expect(
        service.createSchedule(
          {
            organizationId: 'org_1',
            farmId: 'farm_1',
            fieldId: 'field_1',
            plannedPlantingDate: '2024-01-15',
          },
          'user_1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when field does not belong to farm', async () => {
      prisma.farm.findUnique.mockResolvedValue({
        id: 'farm_1',
        organizationId: 'org_1',
      });
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        farmId: 'farm_2',
      });

      await expect(
        service.createSchedule(
          {
            organizationId: 'org_1',
            farmId: 'farm_1',
            fieldId: 'field_1',
            plannedPlantingDate: '2024-01-15',
          },
          'user_1',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getSchedules', () => {
    it('returns planting schedules for an organization', async () => {
      prisma.cropCycle.findMany.mockResolvedValue([
        {
          id: 'cycle_1',
          organizationId: 'org_1',
          farmId: 'farm_1',
          fieldId: 'field_1',
          cropVarietyId: 'variety_1',
          name: 'Rice Cycle',
          plantingDate: new Date('2024-01-15'),
          expectedHarvest: new Date('2024-05-15'),
          status: 'PLANNED',
          lifecycleStage: 'LAND_PREPARATION',
          areaHectares: 10,
          notes: null,
          field: { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
          farm: { id: 'farm_1', name: 'North Farm' },
          cropVariety: { id: 'variety_1', name: 'Rice' },
        },
      ]);

      const result = await service.getSchedules(
        { organizationId: 'org_1' },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.length).toBe(1);
      expect(result[0].fieldName).toBe('North Field');
      expect(result[0].farmName).toBe('North Farm');
    });

    it('filters by status when provided', async () => {
      prisma.cropCycle.findMany.mockResolvedValue([]);

      await service.getSchedules(
        { organizationId: 'org_1', status: 'PLANNED' },
        'user_1',
      );

      expect(prisma.cropCycle.findMany).toHaveBeenCalledWith({
        where: {
          organizationId: 'org_1',
          status: 'PLANNED',
        },
        include: {
          field: { select: { id: true, name: true, farmId: true } },
          farm: { select: { id: true, name: true } },
          cropVariety: { select: { id: true, name: true } },
        },
        orderBy: { plantingDate: 'asc' },
      });
    });
  });

  describe('getCalendarView', () => {
    it('returns calendar view with summary counts', async () => {
      prisma.cropCycle.findMany.mockResolvedValue([
        {
          id: 'cycle_1',
          organizationId: 'org_1',
          farmId: 'farm_1',
          fieldId: 'field_1',
          cropVarietyId: null,
          name: 'Rice Cycle',
          plantingDate: new Date('2024-02-01'),
          expectedHarvest: new Date('2024-06-01'),
          status: 'PLANNED',
          lifecycleStage: 'LAND_PREPARATION',
          areaHectares: 10,
          notes: null,
          field: { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
          farm: { id: 'farm_1', name: 'North Farm' },
          cropVariety: null,
        },
        {
          id: 'cycle_2',
          organizationId: 'org_1',
          farmId: 'farm_1',
          fieldId: 'field_2',
          cropVarietyId: null,
          name: 'Wheat Cycle',
          plantingDate: new Date('2024-03-01'),
          expectedHarvest: new Date('2024-07-01'),
          status: 'GROWING',
          lifecycleStage: 'VEGETATIVE_GROWTH',
          areaHectares: 5,
          notes: null,
          field: { id: 'field_2', name: 'South Field', farmId: 'farm_1' },
          farm: { id: 'farm_1', name: 'North Farm' },
          cropVariety: null,
        },
      ]);

      const result = await service.getCalendarView(
        'org_1',
        'user_1',
        '2024-01-01',
        '2024-12-31',
      );

      expect(result.organizationId).toBe('org_1');
      expect(result.entries.length).toBe(2);
      expect(result.summary.total).toBe(2);
      expect(result.summary.planned).toBe(1);
      expect(result.summary.growing).toBe(1);
    });
  });

  describe('updateSchedule', () => {
    it('updates a planting schedule', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue({
        id: 'cycle_1',
        organizationId: 'org_1',
      });
      prisma.cropCycle.update.mockResolvedValue({
        id: 'cycle_1',
        organizationId: 'org_1',
        farmId: 'farm_1',
        fieldId: 'field_1',
        cropVarietyId: 'variety_1',
        name: 'Rice Cycle',
        plantingDate: new Date('2024-02-01'),
        expectedHarvest: new Date('2024-06-01'),
        actualHarvest: null,
        status: 'PLANTING',
        lifecycleStage: 'PLANTING',
        areaHectares: 10,
        notes: 'Updated notes',
        field: { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
        farm: { id: 'farm_1', name: 'North Farm' },
        cropVariety: { id: 'variety_1', name: 'Rice' },
      });

      const result = await service.updateSchedule(
        'cycle_1',
        { status: 'PLANTING', notes: 'Updated notes' },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(result.status).toBe('PLANTING');
      expect(result.notes).toBe('Updated notes');
    });

    it('throws NotFoundException when schedule does not exist', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue(null);

      await expect(
        service.updateSchedule('cycle_1', { status: 'PLANTING' }, 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteSchedule', () => {
    it('deletes a planting schedule', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue({
        id: 'cycle_1',
        organizationId: 'org_1',
      });
      prisma.cropCycle.delete.mockResolvedValue({ id: 'cycle_1' });

      const result = await service.deleteSchedule('cycle_1', 'user_1');

      expect(result.deleted).toBe(true);
    });

    it('throws NotFoundException when schedule does not exist', async () => {
      prisma.cropCycle.findUnique.mockResolvedValue(null);

      await expect(
        service.deleteSchedule('cycle_1', 'user_1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUpcomingPlantings', () => {
    it('returns upcoming plantings within N days', async () => {
      prisma.cropCycle.findMany.mockResolvedValue([
        {
          id: 'cycle_1',
          organizationId: 'org_1',
          farmId: 'farm_1',
          fieldId: 'field_1',
          cropVarietyId: null,
          name: 'Rice Cycle',
          plantingDate: new Date('2024-02-01'),
          expectedHarvest: new Date('2024-06-01'),
          status: 'PLANNED',
          lifecycleStage: 'LAND_PREPARATION',
          areaHectares: 10,
          notes: null,
          field: { id: 'field_1', name: 'North Field', farmId: 'farm_1' },
          farm: { id: 'farm_1', name: 'North Farm' },
          cropVariety: null,
        },
      ]);

      const result = await service.getUpcomingPlantings('org_1', 'user_1', 30);

      expect(result.length).toBe(1);
      expect(result[0].status).toBe('PLANNED');
    });
  });
});
