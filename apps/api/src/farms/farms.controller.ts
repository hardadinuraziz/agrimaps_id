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
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateFarmDto } from './dto/create-farm.dto.js';
import { UpdateFarmDto } from './dto/update-farm.dto.js';
import { FarmsService } from './farms.service.js';

@ApiTags('Farms')
@Controller('farms')
@UseGuards(JwtAuthGuard)
export class FarmsController {
  constructor(private readonly farmsService: FarmsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all farms for the authenticated user' })
  findAll(@Req() request: AuthenticatedRequest) {
    return this.farmsService.findAll(request.user.sub);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get aggregate farm portfolio summary for a user' })
  getSummary(@Req() request: AuthenticatedRequest) {
    return this.farmsService.getPortfolioSummary(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a farm owned by the authenticated user' })
  @ApiParam({ name: 'id', type: String })
  findOne(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.farmsService.findOne(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a farm' })
  @ApiBody({ type: CreateFarmDto })
  create(
    @Body() dto: CreateFarmDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.farmsService.create(dto, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a farm' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateFarmDto })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateFarmDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.farmsService.update(
      id,
      {
        name: dto.name,
        description: dto.description,
        address: dto.address,
        location: dto.location,
        areaHectares: dto.areaHectares,
        status: dto.status,
      },
      request.user.sub,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a farm' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.farmsService.remove(id, request.user.sub);
  }
}
