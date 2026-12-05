import {
  IsOptional,
  IsString,
  IsEnum,
  IsNumber,
  IsInt,
  IsIn,
  IsUUID,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

import { Type } from 'class-transformer';
import { Difficulty } from '@prisma/client';

export class SearchCoursesDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @IsOptional()
  @IsUUID('4')
  instructorId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  skill?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  minRating?: number;

  @IsOptional()
  @IsIn([
    'relevance',
    'newest',
    'rating',
    'popular',
  ])
  sort?: string = 'relevance';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 12;
}