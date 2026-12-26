import {
  IsEnum,
  IsOptional,
  IsString,
  IsDateString,
} from 'class-validator';

export enum CustomerActivityTypeDto {
  STAGE_CHANGE = 'stage_change',
  NOTE_ADDED = 'note_added',
  FOLLOW_UP_CREATED = 'follow_up_created',
  FOLLOW_UP_COMPLETED = 'follow_up_completed',
  EMAIL_SENT = 'email_sent',
  CALL_LOGGED = 'call_logged',
  MEETING_SCHEDULED = 'meeting_scheduled',
  DOCUMENT_UPLOADED = 'document_uploaded',
  HEALTH_SCORE_UPDATED = 'health_score_updated',
  TICKET_CREATED = 'ticket_created',
  TICKET_RESOLVED = 'ticket_resolved',
}

export class CreateCustomerActivityDto {
  @IsEnum(CustomerActivityTypeDto)
  activityType: CustomerActivityTypeDto;

  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  activityDate?: string;
}

export class UpdateCustomerActivityDto {
  @IsOptional()
  @IsEnum(CustomerActivityTypeDto)
  activityType?: CustomerActivityTypeDto;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
