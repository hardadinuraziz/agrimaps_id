import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CustomerSegmentationService } from './customer-segmentation.service.js';
import {
  CreateCustomerSegmentDto,
  UpdateCustomerSegmentDto,
  CustomerSegmentQueryDto,
} from './customer-segmentation.dto.js';

@ApiTags('Customer Segmentation')
@Controller('customer-segments')
@UseGuards(JwtAuthGuard)
export class CustomerSegmentationController {
  constructor(private readonly service: CustomerSegmentationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a customer segment' })
  create(
    @Body() dto: CreateCustomerSegmentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createSegment(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List customer segments' })
  list(
    @Query() dto: CustomerSegmentQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listSegments(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer segment' })
  get(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getSegment(id, request.user.sub, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a customer segment' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerSegmentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateSegment(id, request.user.sub, request.user.sub, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer segment' })
  delete(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.deleteSegment(id, request.user.sub, request.user.sub);
  }

  @Get(':id/evaluate')
  @ApiOperation({ summary: 'Evaluate segment membership' })
  evaluate(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.evaluateSegmentMembership(id, request.user.sub, request.user.sub);
  }

  @Get(':id/memberships')
  @ApiOperation({ summary: 'Get segment memberships' })
  memberships(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getSegmentMemberships(id, request.user.sub, request.user.sub);
  }
}
