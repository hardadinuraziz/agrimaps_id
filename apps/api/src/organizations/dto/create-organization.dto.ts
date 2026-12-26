import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Green Valley Farms' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({ example: 'green-valley-farms' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @MinLength(2)
  slug?: string;

  @ApiPropertyOptional({ example: 'Agricultural production and land analysis' })
  @IsOptional()
  @IsString()
  description?: string;
}
