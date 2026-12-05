import {
  IsString,
  IsOptional,
  IsEnum,
  IsUrl,
  MinLength,
  MaxLength,
  IsArray,
  IsUUID,
  ArrayUnique,
  ArrayMaxSize,
} from 'class-validator';

import { Difficulty } from '@prisma/client';

export class CreateCourseDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title: string;

  @IsString()
  @MinLength(10)
  @MaxLength(10000)
  description: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category: string;

  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @IsOptional()
  @IsUrl()
  thumbnailUrl?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  skillIds?: string[];
}