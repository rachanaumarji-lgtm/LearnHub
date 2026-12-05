
import {
  IsString,
  IsOptional,
  IsArray,
  IsUUID,
  ArrayMinSize,
  ArrayMaxSize,
  ArrayUnique,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateGoalDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  skillIds: string[];
}
