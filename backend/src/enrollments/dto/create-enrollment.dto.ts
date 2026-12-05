
import { IsUUID } from 'class-validator';

export class CreateEnrollmentDto {
  @IsUUID('4')
  courseId: string;
}
