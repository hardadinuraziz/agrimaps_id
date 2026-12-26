import { Injectable } from '@nestjs/common';
import { GisService } from '../gis/gis.service.js';

export type FieldMeasurementInput = {
  polygon: number[][][];
  cropType?: string;
};

@Injectable()
export class MeasurementsService {
  constructor(private readonly gisService: GisService) {}

  measureField(input: FieldMeasurementInput) {
    const polygon = input.polygon;
    const areaSqMeters = this.gisService.calculateAreaSqMeters(polygon);
    const perimeterMeters = this.gisService.calculatePerimeterMeters(polygon);
    const centroid = this.gisService.calculateCentroid(polygon);

    return {
      cropType: input.cropType ?? 'unknown',
      areaSqMeters,
      perimeterMeters,
      centroid,
      valid: true,
    };
  }
}
