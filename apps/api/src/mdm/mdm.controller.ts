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
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { MdmService, type MdmEntityKind } from './mdm.service.js';

const VALID_KINDS: MdmEntityKind[] = [
  'customer',
  'unit-of-measure',
  'currency',
  'equipment',
  'material',
];

function isValidKind(kind: string): kind is MdmEntityKind {
  return VALID_KINDS.includes(kind as MdmEntityKind);
}

@ApiTags('Master Data Management')
@Controller('mdm')
@UseGuards(JwtAuthGuard)
export class MdmController {
  constructor(private readonly mdm: MdmService) {}

  @Get(':kind')
  @ApiOperation({ summary: 'List master data records by entity type' })
  @ApiParam({ name: 'kind', enum: VALID_KINDS })
  list(
    @Param('kind') kind: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!isValidKind(kind)) {
      throw new Error(`Invalid entity kind: ${kind}`);
    }
    return this.mdm.list(kind, request.user.sub);
  }

  @Get(':kind/:id')
  @ApiOperation({ summary: 'Get a master data record by ID' })
  @ApiParam({ name: 'kind', enum: VALID_KINDS })
  get(
    @Param('kind') kind: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!isValidKind(kind)) {
      throw new Error(`Invalid entity kind: ${kind}`);
    }
    return this.mdm.get(kind, id, request.user.sub);
  }

  @Post(':kind')
  @ApiOperation({ summary: 'Create a master data record' })
  @ApiParam({ name: 'kind', enum: VALID_KINDS })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  create(
    @Param('kind') kind: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    if (!isValidKind(kind)) {
      throw new Error(`Invalid entity kind: ${kind}`);
    }
    return this.mdm.create(kind, request.user.sub, body.data, request.user.sub);
  }

  @Patch(':kind/:id')
  @ApiOperation({ summary: 'Update a master data record' })
  @ApiParam({ name: 'kind', enum: VALID_KINDS })
  @ApiBody({ schema: { type: 'object', properties: { data: { type: 'object' } } } })
  update(
    @Param('kind') kind: string,
    @Param('id') id: string,
    @Body() body: { data: Record<string, any> },
    @Req() request: AuthenticatedRequest,
  ) {
    if (!isValidKind(kind)) {
      throw new Error(`Invalid entity kind: ${kind}`);
    }
    return this.mdm.update(kind, id, request.user.sub, body.data, request.user.sub);
  }

  @Delete(':kind/:id')
  @ApiOperation({ summary: 'Delete a master data record' })
  @ApiParam({ name: 'kind', enum: VALID_KINDS })
  remove(
    @Param('kind') kind: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!isValidKind(kind)) {
      throw new Error(`Invalid entity kind: ${kind}`);
    }
    return this.mdm.remove(kind, id, request.user.sub);
  }

  @Get('governance/quality-issues')
  @ApiOperation({ summary: 'List data quality issues' })
  qualityIssues(@Req() request: AuthenticatedRequest) {
    return this.mdm.getDataQualityIssues(request.user.sub);
  }

  @Get('governance/duplicates')
  @ApiOperation({ summary: 'List duplicate records' })
  duplicates(@Req() request: AuthenticatedRequest) {
    return this.mdm.getDuplicateRecords(request.user.sub);
  }

  @Get('governance/lineage')
  @ApiOperation({ summary: 'List data lineage records' })
  lineage(@Req() request: AuthenticatedRequest) {
    return this.mdm.getLineage(request.user.sub);
  }

  @Post('governance/approval-requests')
  @ApiOperation({ summary: 'Create an MDM approval request' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        requestType: { type: 'string' },
        entityType: { type: 'string' },
        entityId: { type: 'string' },
        proposedValues: { type: 'object' },
        currentValues: { type: 'object' },
      },
    },
  })
  createApprovalRequest(
    @Body() body: {
      requestType: string;
      entityType: string;
      entityId: string;
      proposedValues?: Record<string, any>;
      currentValues?: Record<string, any>;
    },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mdm.createApprovalRequest(
      request.user.sub,
      body.requestType,
      body.entityType,
      body.entityId,
      body.proposedValues ?? {},
      body.currentValues ?? {},
      request.user.sub,
    );
  }

  @Get('governance/approval-requests')
  @ApiOperation({ summary: 'List MDM approval requests' })
  listApprovalRequests(@Req() request: AuthenticatedRequest) {
    return this.mdm.listApprovalRequests(request.user.sub);
  }

  @Patch('governance/approval-requests/:id/decide')
  @ApiOperation({ summary: 'Approve or reject an MDM approval request' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
        rejectionReason: { type: 'string' },
      },
    },
  })
  decideApproval(
    @Param('id') id: string,
    @Body() body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mdm.decideApproval(
      request.user.sub,
      id,
      body.status,
      request.user.sub,
      body.rejectionReason,
    );
  }
}
