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
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CustomerNotificationService } from './customer-notification.service.js';
import { CreateCustomerNotificationDto } from './customer-notification.dto.js';

@ApiTags('Customer Notifications')
@Controller('customers/notifications')
@UseGuards(JwtAuthGuard)
export class CustomerNotificationController {
  constructor(private readonly service: CustomerNotificationService) {}

  @Get()
  @ApiOperation({ summary: 'List customer notifications' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer notification' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer notification' })
  create(
    @Body() dto: CreateCustomerNotificationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, dto, request.user.sub);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.markRead(id, request.user.sub, request.user.sub);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@Req() request: AuthenticatedRequest) {
    return this.service.markAllRead(request.user.sub, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer notification' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
