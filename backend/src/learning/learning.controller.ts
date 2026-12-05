
import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { LearningService } from './learning.service';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('learning')
@UseGuards(JwtAuthGuard)
export class LearningController {
  constructor(
    private readonly learningService: LearningService,
  ) {}

  @Get('courses/:courseId')
  getCourse(
    @Req() req: { user: { id: string } },
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ) {
    return this.learningService.getCourse(
      req.user.id,
      courseId,
    );
  }

  @Patch('lessons/:lessonId/progress')
  updateProgress(
    @Req() req: { user: { id: string } },
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.learningService.updateProgress(
      req.user.id,
      lessonId,
      dto,
    );
  }

  @Post('lessons/:lessonId/complete')
  completeLesson(
    @Req() req: { user: { id: string } },
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
  ) {
    return this.learningService.completeLesson(
      req.user.id,
      lessonId,
    );
  }
}
