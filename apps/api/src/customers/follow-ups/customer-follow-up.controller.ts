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
import { CustomerFollowUpService } from './customer-follow-up.service.js';
import {
  CreateCustomerFollowUpDto,
  UpdateCustomerFollowUpDto,
} from './customer-follow-up.dto.js';

@ApiTags('Customer Follow-Ups')
@Controller('customers/:customerLifecycleId/follow-ups')
@UseGuards(JwtAuthGuard)
export class CustomerFollowUpController {
  constructor(private readonly service: CustomerFollowUpService) {}

  @Get()
  @ApiOperation({ summary: 'List customer follow-ups' })
  list(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(customerLifecycleId, request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer follow-up' })
  get(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer follow-up' })
  create(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Body() dto: CreateCustomerFollowUpDto,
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
  @ApiOperation({ summary: 'Update a customer follow-up' })
  update(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerFollowUpDto,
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
  @ApiOperation({ summary: 'Delete a customer follow-up' })
  remove(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
