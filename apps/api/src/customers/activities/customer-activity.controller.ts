import {
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { CustomerActivityService } from './customer-activity.service.js';
import {
  CreateCustomerActivityDto,
  UpdateCustomerActivityDto,
} from './customer-activity.dto.js';

@ApiTags('Customer Activities')
@Controller('customers/:customerLifecycleId/activities')
@UseGuards(JwtAuthGuard)
export class CustomerActivityController {
  constructor(private readonly service: CustomerActivityService) {}

  @Get()
  @ApiOperation({ summary: 'List customer activities' })
  list(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(customerLifecycleId, request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer activity' })
  get(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer activity' })
  create(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Body() dto: CreateCustomerActivityDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(
      customerLifecycleId,
      request.user.sub,
      dto,
      request.user.sub,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a customer activity' })
  update(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerActivityDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(
      id,
      request.user.sub,
      dto,
      request.user.sub,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer activity' })
  remove(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
