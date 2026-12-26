import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { MeasurementsService } from './measurements.service.js';

@ApiTags('Measurements')
@Controller('measurements')
@UseGuards(JwtAuthGuard)
export class MeasurementsController {
  constructor(private readonly measurementsService: MeasurementsService) {}

  @Post('field')
  @ApiOperation({ summary: 'Measure a field polygon area, perimeter, and centroid' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        polygon: {
          type: 'array',
          items: { type: 'array', items: { type: 'number' } },
        },
        cropType: { type: 'string' },
      },
    },
  })
  measureField(@Body() body: { polygon: number[][][]; cropType?: string }) {
    return this.measurementsService.measureField(body);
  }
}
