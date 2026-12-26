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
import { SupplierService } from './services/supplier.service.js';

@ApiTags('Agriculture - Suppliers')
@Controller('agriculture/suppliers')
@UseGuards(JwtAuthGuard)
export class SupplierController {
  constructor(private readonly supplier: SupplierService) {}

  @Post()
  @ApiOperation({ summary: 'Create a supplier' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      name: string;
      contactPerson?: string;
      phone?: string;
      email?: string;
      address?: string;
      taxId?: string;
      status?: string;
      notes?: string;
    },
  ) {
    return this.supplier.create(body, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List suppliers' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.supplier.list(
      {
        organizationId,
        status,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get(':supplierId')
  @ApiOperation({ summary: 'Get a supplier by ID' })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('supplierId') supplierId: string,
  ) {
    return this.supplier.getOne(supplierId, request.user.sub);
  }

  @Put(':supplierId')
  @ApiOperation({ summary: 'Update a supplier' })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('supplierId') supplierId: string,
    @Body() body: {
      name?: string;
      contactPerson?: string;
      phone?: string;
      email?: string;
      address?: string;
      taxId?: string;
      status?: string;
      notes?: string;
    },
  ) {
    return this.supplier.update(supplierId, body, request.user.sub);
  }

  @Delete(':supplierId')
  @ApiOperation({ summary: 'Delete a supplier' })
  async deleteSupplier(
    @Req() request: AuthenticatedRequest,
    @Param('supplierId') supplierId: string,
  ) {
    return this.supplier.deleteSupplier(supplierId, request.user.sub);
  }
}
