import { describe, expect, it } from 'vitest';
import { GisService } from '../gis/gis.service.js';
import { MeasurementsService } from './measurements.service.js';

describe('MeasurementsService', () => {
  it('returns computed field metrics for a polygon', () => {
    const service = new MeasurementsService(new GisService());
    const polygon = [[ [0, 0], [0, 2], [2, 2], [2, 0], [0, 0] ]];

    const summary = service.measureField({ polygon, cropType: 'Maize' });
    expect(summary.valid).toBe(true);
    expect(summary.cropType).toBe('Maize');
    expect(summary.areaSqMeters).toBeGreaterThan(0);
    expect(summary.perimeterMeters).toBeGreaterThan(0);
  });
});
