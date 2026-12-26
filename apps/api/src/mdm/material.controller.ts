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
import { MaterialService } from './material.service.js';

@ApiTags('Materials')
@Controller('mdm/materials')
@UseGuards(JwtAuthGuard)
export class MaterialController {
  constructor(private readonly service: MaterialService) {}

  @Get()
  @ApiOperation({ summary: 'List materials' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a material by ID' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a material' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  create(
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, body.data, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a material' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  update(
    @Param('id') id: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(id, request.user.sub, body.data, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a material' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub);
  }
}
