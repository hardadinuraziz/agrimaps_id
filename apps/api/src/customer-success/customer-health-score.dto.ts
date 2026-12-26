import {
  IsNumber,
  IsOptional,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class CalculateHealthScoreDto {
  @IsNumber()
  @IsInt()
  @Min(0)
  @Max(100)
  score: number;

  @IsOptional()
  factors?: Record<string, any>;
}
