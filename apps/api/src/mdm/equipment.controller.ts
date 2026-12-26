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
import { EquipmentService } from './equipment.service.js';

@ApiTags('Equipment')
@Controller('mdm/equipment')
@UseGuards(JwtAuthGuard)
export class EquipmentController {
  constructor(private readonly service: EquipmentService) {}

  @Get()
  @ApiOperation({ summary: 'List equipment' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get equipment by ID' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create equipment' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  create(
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, body.data, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update equipment' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  update(
    @Param('id') id: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(id, request.user.sub, body.data, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete equipment' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub);
  }
}
