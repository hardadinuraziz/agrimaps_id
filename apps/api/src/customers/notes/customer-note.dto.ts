import { IsOptional, IsString } from 'class-validator';

export class CreateCustomerNoteDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  title?: string;
}

export class UpdateCustomerNoteDto {
  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  title?: string;
}
