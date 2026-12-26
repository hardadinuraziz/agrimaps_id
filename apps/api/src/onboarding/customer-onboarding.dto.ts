import {
  IsArray,
  IsOptional,
  IsNumber,
  IsString,
  IsDateString,
} from 'class-validator';

export class CreateCustomerOnboardingDto {
  @IsString()
  customerLifecycleId: string;

  @IsOptional()
  @IsNumber()
  currentStep?: number;

  @IsOptional()
  @IsArray()
  completedSteps?: string[];

  @IsOptional()
  @IsString()
  status?: string;
}

export class UpdateOnboardingStepDto {
  @IsNumber()
  currentStep: number;

  @IsArray()
  completedSteps: string[];
}
