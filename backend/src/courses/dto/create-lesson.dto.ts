import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  IsUrl,
  Min,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateLessonDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsUrl()
  videoUrl?: string;

  @IsOptional()
  @IsUrl()
  resourceUrl?: string;

  @IsInt()
  @Min(0)
  duration: number;

  @IsInt()
  @Min(1)
  position: number;

  @IsOptional()
  @IsBoolean()
  isPreview?: boolean;
}