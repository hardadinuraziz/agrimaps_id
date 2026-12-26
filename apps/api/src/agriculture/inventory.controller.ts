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
import { InventoryService } from './services/inventory.service.js';

@ApiTags('Agriculture - Inventory')
@Controller('agriculture/inventory')
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Post('items')
  @ApiOperation({ summary: 'Create an inventory item' })
  async createItem(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      fieldId?: string;
      supplierId?: string;
      name: string;
      category: string;
      quantity?: number;
      unit: string;
      minThreshold?: number;
      costPerUnit?: number;
    },
  ) {
    return this.inventory.createItem(body, request.user.sub);
  }

  @Get('items')
  @ApiOperation({ summary: 'List inventory items' })
  async listItems(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('category') category?: string,
    @Query('supplierId') supplierId?: string,
    @Query('lowStockOnly') lowStockOnly?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.inventory.listItems(
      {
        organizationId,
        fieldId,
        category,
        supplierId,
        lowStockOnly: lowStockOnly === 'true',
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get('items/:itemId')
  @ApiOperation({ summary: 'Get an inventory item by ID' })
  async getItem(
    @Req() request: AuthenticatedRequest,
    @Param('itemId') itemId: string,
  ) {
    return this.inventory.getItem(itemId, request.user.sub);
  }

  @Put('items/:itemId')
  @ApiOperation({ summary: 'Update an inventory item' })
  async updateItem(
    @Req() request: AuthenticatedRequest,
    @Param('itemId') itemId: string,
    @Body() body: {
      name?: string;
      category?: string;
      quantity?: number;
      unit?: string;
      minThreshold?: number;
      costPerUnit?: number;
      supplierId?: string;
      fieldId?: string;
    },
  ) {
    return this.inventory.updateItem(itemId, body, request.user.sub);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Delete an inventory item' })
  async deleteItem(
    @Req() request: AuthenticatedRequest,
    @Param('itemId') itemId: string,
  ) {
    return this.inventory.deleteItem(itemId, request.user.sub);
  }

  @Post('movements')
  @ApiOperation({ summary: 'Create an inventory movement' })
  async createMovement(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      inventoryItemId: string;
      type: string;
      quantity: number;
      unitCost?: number;
      purchaseOrderId?: string;
      referenceId?: string;
      notes?: string;
    },
  ) {
    return this.inventory.createMovement(body, request.user.sub);
  }

  @Get('movements')
  @ApiOperation({ summary: 'List inventory movements' })
  async listMovements(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('inventoryItemId') inventoryItemId?: string,
    @Query('type') type?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.inventory.listMovements(
      {
        organizationId,
        inventoryItemId,
        type,
        startDate,
        endDate,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get('low-stock')
  @ApiOperation({ summary: 'Get low stock items' })
  async getLowStockItems(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.inventory.getLowStockItems(organizationId, request.user.sub);
  }

  @Get('valuation')
  @ApiOperation({ summary: 'Get inventory valuation' })
  async getInventoryValuation(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.inventory.getInventoryValuation(organizationId, request.user.sub);
  }
}
