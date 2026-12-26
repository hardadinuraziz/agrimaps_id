import { PartialType } from '@nestjs/swagger';
import { CreateFarmDto } from './create-farm.dto.js';

export class UpdateFarmDto extends PartialType(CreateFarmDto) {}
