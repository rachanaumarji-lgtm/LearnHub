
import {
  IsIn,
  IsOptional,
  IsUUID,
  IsObject,
} from 'class-validator';

import { InteractionType } from '@prisma/client';

export class CreateInteractionDto {
  @IsIn([
    InteractionType.VIEW,
    InteractionType.SEARCH,
    InteractionType.CLICK,
    InteractionType.START_LESSON,
    InteractionType.RECOMMENDATION_IMPRESSION,
InteractionType.RECOMMENDATION_CLICK,
  ])
  type: InteractionType;

  @IsOptional()
  @IsUUID('4')
  courseId?: string;

  @IsOptional()
  @IsUUID('4')
  lessonId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
