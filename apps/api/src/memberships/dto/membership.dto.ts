import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import type { AssignableMembershipRole } from '../memberships.service.js';

const assignableRoles = ['ADMIN', 'MEMBER', 'VIEWER'] as const;

export class CreateMembershipDto {
  @ApiProperty({ example: 'user_123' })
  @IsString()
  userId: string;

  @ApiPropertyOptional({ enum: assignableRoles, default: 'MEMBER' })
  @IsOptional()
  @IsIn(assignableRoles)
  role?: AssignableMembershipRole;
}

export class UpdateMembershipRoleDto {
  @ApiProperty({ enum: assignableRoles })
  @IsIn(assignableRoles)
  role: AssignableMembershipRole;
}
