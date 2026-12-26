import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { FieldStatus } from '../../prisma/prisma.types.js';

export class CreateFieldDto {
  @ApiProperty({ example: 'Blok A' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({ example: 'FLD-001' })
  @IsOptional()
  @IsString()
  fieldCode?: string;

  @ApiPropertyOptional({ example: 'Padi' })
  @IsOptional()
  @IsString()
  cropType?: string;

  @ApiPropertyOptional({ example: '2026-11-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  plantingDate?: Date;

  @ApiPropertyOptional({ example: '2027-05-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  harvestDate?: Date;

  @ApiPropertyOptional({ enum: FieldStatus, default: FieldStatus.ACTIVE })
  @IsOptional()
  @IsEnum(FieldStatus)
  status?: FieldStatus;

  @ApiPropertyOptional({ example: 12.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaHectares?: number;

  @ApiPropertyOptional({ example: 450.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  perimeterMeters?: number;

  @ApiPropertyOptional({ example: '{"type":"Polygon","coordinates":[[...]]}' })
  @IsOptional()
  @IsString()
  boundaryGeoJson?: string;
}
