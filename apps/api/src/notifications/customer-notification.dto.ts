import {
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';

export enum CustomerNotificationTypeDto {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  PUSH = 'PUSH',
  IN_APP = 'IN_APP',
}

export class CreateCustomerNotificationDto {
  @IsString()
  userId: string;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsEnum(CustomerNotificationTypeDto)
  type?: CustomerNotificationTypeDto;
}
