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
import { CustomerNoteService } from './customer-note.service.js';
import { CreateCustomerNoteDto, UpdateCustomerNoteDto } from './customer-note.dto.js';

@ApiTags('Customer Notes')
@Controller('customers/:customerLifecycleId/notes')
@UseGuards(JwtAuthGuard)
export class CustomerNoteController {
  constructor(private readonly service: CustomerNoteService) {}

  @Get()
  @ApiOperation({ summary: 'List customer notes' })
  list(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(customerLifecycleId, request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer note' })
  get(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer note' })
  create(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Body() dto: CreateCustomerNoteDto,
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
  @ApiOperation({ summary: 'Update a customer note' })
  update(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerNoteDto,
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
  @ApiOperation({ summary: 'Delete a customer note' })
  remove(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
