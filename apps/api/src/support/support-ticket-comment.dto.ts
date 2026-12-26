import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class CreateSupportTicketCommentDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}
