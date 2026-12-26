import {
  IsOptional,
  IsString,
  IsBoolean,
  IsUrl,
} from 'class-validator';

export class CreateCustomerDocumentDto {
  @IsString()
  fileName: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;

  @IsOptional()
  @IsString()
  customerLifecycleId?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
