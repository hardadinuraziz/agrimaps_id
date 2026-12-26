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
import { PurchaseOrderService } from './services/purchase-order.service.js';

@ApiTags('Agriculture - Purchase Orders')
@Controller('agriculture/purchase-orders')
@UseGuards(JwtAuthGuard)
export class PurchaseOrderController {
  constructor(private readonly purchaseOrder: PurchaseOrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a purchase order' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      supplierId: string;
      poNumber: string;
      expectedDelivery?: string;
      notes?: string;
      createdById?: string;
    },
  ) {
    return this.purchaseOrder.create(body, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List purchase orders' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('supplierId') supplierId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.purchaseOrder.list(
      {
        organizationId,
        supplierId,
        status,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get(':poId')
  @ApiOperation({ summary: 'Get a purchase order by ID' })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
  ) {
    return this.purchaseOrder.getOne(poId, request.user.sub);
  }

  @Put(':poId')
  @ApiOperation({ summary: 'Update a purchase order' })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
    @Body() body: {
      supplierId?: string;
      expectedDelivery?: string;
      receivedDate?: string;
      notes?: string;
    },
  ) {
    return this.purchaseOrder.update(poId, body, request.user.sub);
  }

  @Delete(':poId')
  @ApiOperation({ summary: 'Delete a purchase order' })
  async deletePurchaseOrder(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
  ) {
    return this.purchaseOrder.deletePurchaseOrder(poId, request.user.sub);
  }

  @Post(':poId/items')
  @ApiOperation({ summary: 'Add an item to a purchase order' })
  async addItem(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
    @Body() body: {
      inventoryItemId?: string;
      itemName: string;
      category: string;
      quantityOrdered: number;
      quantityReceived?: number;
      unit: string;
      unitCost: number;
      totalCost: number;
      notes?: string;
    },
  ) {
    return this.purchaseOrder.addItem(
      { ...body, purchaseOrderId: poId },
      request.user.sub,
    );
  }

  @Post(':poId/receive')
  @ApiOperation({ summary: 'Receive items for a purchase order' })
  async receive(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
    @Body() body: {
      receivedItems: Array<{
        itemId: string;
        quantityReceived: number;
      }>;
    },
  ) {
    return this.purchaseOrder.receive(poId, body, request.user.sub);
  }

  @Post(':poId/submit')
  @ApiOperation({ summary: 'Submit a purchase order' })
  async submit(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
  ) {
    return this.purchaseOrder.submit(poId, request.user.sub);
  }

  @Post(':poId/approve')
  @ApiOperation({ summary: 'Approve a purchase order' })
  async approve(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
  ) {
    return this.purchaseOrder.approve(poId, request.user.sub);
  }

  @Post(':poId/cancel')
  @ApiOperation({ summary: 'Cancel a purchase order' })
  async cancel(
    @Req() request: AuthenticatedRequest,
    @Param('poId') poId: string,
  ) {
    return this.purchaseOrder.cancel(poId, request.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get purchase order statistics' })
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.purchaseOrder.getStats(organizationId, request.user.sub);
  }
}
