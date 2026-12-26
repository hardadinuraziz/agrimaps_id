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
import { CustomerDocumentService } from './customer-document.service.js';
import { CreateCustomerDocumentDto } from './customer-document.dto.js';

@ApiTags('Customer Documents')
@Controller('customers/documents')
@UseGuards(JwtAuthGuard)
export class CustomerDocumentController {
  constructor(private readonly service: CustomerDocumentService) {}

  @Get()
  @ApiOperation({ summary: 'List customer documents' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(null, request.user.sub, request.user.sub, request.user.role);
  }

  @Get(':customerLifecycleId')
  @ApiOperation({ summary: 'List customer documents for a lifecycle' })
  listForLifecycle(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(customerLifecycleId, request.user.sub, request.user.sub, request.user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer document' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub, request.user.sub, request.user.role);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer document record' })
  create(
    @Body() dto: CreateCustomerDocumentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, dto, request.user.sub, request.user.role);
  }

  @Patch(':id/download')
  @ApiOperation({ summary: 'Mark document as downloaded' })
  download(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.download(id, request.user.sub, request.user.sub, request.user.role);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer document' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub, request.user.sub, request.user.role);
  }
}
