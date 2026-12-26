import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UnitOfMeasureService } from './unit-of-measure.service.js';

@ApiTags('Unit of Measure')
@Controller('mdm/unit-of-measure')
@UseGuards(JwtAuthGuard)
export class UnitOfMeasureController {
  constructor(private readonly service: UnitOfMeasureService) {}

  @Get()
  @ApiOperation({ summary: 'List units of measure' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a unit of measure by ID' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a unit of measure' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  create(
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, body.data, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a unit of measure' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  update(
    @Param('id') id: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(id, request.user.sub, body.data, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a unit of measure' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub);
  }
}
