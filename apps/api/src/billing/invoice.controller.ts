import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { InvoiceService } from './invoice.service.js';
import { CreateInvoiceDto, UpdateInvoiceStatusDto, type InvoiceStatus } from './dto/invoice.dto.js';

@ApiTags('Invoices')
@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoiceController {
  constructor(private readonly invoices: InvoiceService) {}

  @Post()
  @ApiOperation({ summary: 'Create an invoice with line items, tax, and discount snapshot' })
  @ApiBody({ type: CreateInvoiceDto })
  async createInvoice(
    @Body() dto: CreateInvoiceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.invoices.createInvoice(request.user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List invoices for the caller' })
  async listInvoices(
    @Req() request: AuthenticatedRequest,
    @Query('subscriptionId') subscriptionId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('status') status?: InvoiceStatus,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.invoices.listInvoices(request.user.sub, {
      subscriptionId,
      organizationId,
      status,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single invoice by ID' })
  async getInvoice(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.invoices.getInvoice(request.user.sub, id);
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Update invoice status (OPEN -> PAID/VOID/REFUNDED)' })
  @ApiBody({ type: UpdateInvoiceStatusDto })
  async updateInvoiceStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateInvoiceStatusDto,
  ) {
    return this.invoices.updateInvoiceStatus(request.user.sub, id, dto);
  }
}
