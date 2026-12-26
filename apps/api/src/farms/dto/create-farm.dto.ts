import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { FarmStatus } from '../../prisma/prisma.types.js';

export class CreateFarmDto {
  @ApiProperty({ example: 'Ladang Sejahtera' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({ example: 'Lahan padi subak tradisional' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Desa Pancasari, Sukasada, Buleleng, Bali' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Jawa Barat' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 35.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaHectares?: number;

  @ApiPropertyOptional({ enum: FarmStatus, default: FarmStatus.ACTIVE })
  @IsOptional()
  @IsEnum(FarmStatus)
  status?: FarmStatus;

  @ApiProperty({ example: 'org_123' })
  @IsString()
  organizationId: string;
}
