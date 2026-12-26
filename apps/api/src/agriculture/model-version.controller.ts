import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { ModelVersionService } from './services/model-version.service.js';

@ApiTags('Agriculture - Model Versions')
@Controller('agriculture/model-versions')
@UseGuards(JwtAuthGuard)
export class ModelVersionController {
  constructor(private readonly modelVersion: ModelVersionService) {}

  @Post()
  @ApiOperation({ summary: 'Create a model version' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      name: string;
      version: string;
      type: string;
      description?: string;
      isActive?: boolean;
      metrics?: any;
      trainedAt?: string | Date;
    },
  ) {
    return this.modelVersion.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'List model versions' })
  async list(
    @Query('name') name?: string,
    @Query('type') type?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.modelVersion.list({
      name,
      type,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a model version by ID' })
  async getOne(@Param('id') id: string) {
    return this.modelVersion.getOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a model version' })
  async update(
    @Param('id') id: string,
    @Body() body: {
      name?: string;
      version?: string;
      type?: string;
      description?: string;
      isActive?: boolean;
      metrics?: any;
      trainedAt?: string | Date;
    },
  ) {
    return this.modelVersion.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a model version' })
  async delete(@Param('id') id: string) {
    return this.modelVersion.delete(id);
  }

  @Put(':id/activate')
  @ApiOperation({ summary: 'Activate a model version' })
  async activate(@Param('id') id: string) {
    return this.modelVersion.activate(id);
  }

  @Put(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate a model version' })
  async deactivate(@Param('id') id: string) {
    return this.modelVersion.deactivate(id);
  }
}
