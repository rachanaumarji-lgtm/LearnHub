
import {
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

export class UpdateProgressDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  watchTime?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  lastPosition?: number;
}
