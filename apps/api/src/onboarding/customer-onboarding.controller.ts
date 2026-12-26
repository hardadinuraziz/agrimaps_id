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
import { CustomerOnboardingService } from './customer-onboarding.service.js';
import {
  CreateCustomerOnboardingDto,
  UpdateOnboardingStepDto,
} from './customer-onboarding.dto.js';

@ApiTags('Customer Onboarding')
@Controller('customers/onboarding')
@UseGuards(JwtAuthGuard)
export class CustomerOnboardingController {
  constructor(private readonly service: CustomerOnboardingService) {}

  @Get()
  @ApiOperation({ summary: 'List customer onboarding records' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer onboarding record' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer onboarding record' })
  create(
    @Body() dto: CreateCustomerOnboardingDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, dto, request.user.sub);
  }

  @Patch(':id/step')
  @ApiOperation({ summary: 'Update onboarding step progress' })
  updateStep(
    @Param('id') id: string,
    @Body() dto: UpdateOnboardingStepDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateStep(
      id,
      request.user.sub,
      dto.currentStep,
      dto.completedSteps,
      request.user.sub,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer onboarding record' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
