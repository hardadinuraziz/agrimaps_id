import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUrl } from 'class-validator';

export class CreatePortalSessionDto {
  @ApiPropertyOptional({
    description: 'Optional return URL after the customer portal closes.',
    example: 'http://127.0.0.1:3000/dashboard',
  })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  returnUrl?: string;
}
