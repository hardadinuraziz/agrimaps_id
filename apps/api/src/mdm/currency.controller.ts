import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrencyService } from './currency.service.js';

@ApiTags('Currencies')
@Controller('mdm/currencies')
@UseGuards(JwtAuthGuard)
export class CurrencyController {
  constructor(private readonly service: CurrencyService) {}

  @Get()
  @ApiOperation({ summary: 'List currencies' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a currency by ID' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a currency' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  create(
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, body.data, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a currency' })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  update(
    @Param('id') id: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(id, request.user.sub, body.data, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a currency' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub);
  }
}
