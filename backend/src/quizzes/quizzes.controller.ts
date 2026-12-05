
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { QuizzesService } from './quizzes.service';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('quizzes')
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(
    private readonly quizzesService: QuizzesService,
  ) {}

  @Post()
  create(
    @Req() req: { user: { id: string; role: Role } },
    @Body() dto: CreateQuizDto,
  ) {
    return this.quizzesService.create(
      req.user.id,
      req.user.role,
      dto,
    );
  }

  @Get(':quizId')
  getQuiz(
    @Req() req: { user: { id: string } },
    @Param('quizId', ParseUUIDPipe) quizId: string,
  ) {
    return this.quizzesService.getQuiz(
      req.user.id,
      quizId,
    );
  }

  @Post(':quizId/submit')
  submit(
    @Req() req: { user: { id: string } },
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() dto: SubmitQuizDto,
  ) {
    return this.quizzesService.submit(
      req.user.id,
      quizId,
      dto,
    );
  }

  @Get(':quizId/attempts')
  getAttempts(
    @Req() req: { user: { id: string } },
    @Param('quizId', ParseUUIDPipe) quizId: string,
  ) {
    return this.quizzesService.getAttempts(
      req.user.id,
      quizId,
    );
  }
}
