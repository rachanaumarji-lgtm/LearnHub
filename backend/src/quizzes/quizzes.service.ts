
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LearningService } from '../learning/learning.service';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';

@Injectable()
export class QuizzesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly learningService: LearningService,
  ) {}

  async create(
    userId: string,
    role: Role,
    dto: CreateQuizDto,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: dto.lessonId },
      include: {
        course: true,
        quiz: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (
      role !== Role.ADMIN &&
      (role !== Role.INSTRUCTOR ||
        lesson.course.instructorId !== userId)
    ) {
      throw new ForbiddenException(
        'Only the course instructor or admin can create quizzes',
      );
    }

    if (lesson.quiz) {
      throw new ConflictException(
        'This lesson already has a quiz',
      );
    }

    for (const question of dto.questions) {
      if (
        question.correctAnswer >= question.options.length
      ) {
        throw new BadRequestException(
          'Invalid correct answer index',
        );
      }
    }

    return this.prisma.quiz.create({
      data: {
        lessonId: dto.lessonId,
        title: dto.title,
        passingScore: dto.passingScore ?? 60,
        questions: {
          create: dto.questions.map((question, index) => ({
            question: question.question,
            options: question.options,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            position: index + 1,
          })),
        },
      },
      include: { questions: true },
    });
  }

  async getQuiz(userId: string, quizId: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        lesson: {
          select: {
            id: true,
            courseId: true,
          },
        },
        questions: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            question: true,
            options: true,
            position: true,
          },
        },
      },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    await this.learningService.checkAccess(
      userId,
      quiz.lesson.courseId,
    );

    return quiz;
  }

  async submit(
    userId: string,
    quizId: string,
    dto: SubmitQuizDto,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const quiz = await tx.quiz.findUnique({
          where: { id: quizId },
          include: {
            lesson: true,
            questions: true,
          },
        });

        if (!quiz) {
          throw new NotFoundException('Quiz not found');
        }

        await this.learningService.checkAccess(
          userId,
          quiz.lesson.courseId,
          tx,
        );

        const totalQuestions = quiz.questions.length;

        if (
          totalQuestions === 0 ||
          dto.answers.length !== totalQuestions
        ) {
          throw new BadRequestException(
            'Answer every question exactly once',
          );
        }

        const answerMap = new Map(
          dto.answers.map((answer) => [
            answer.questionId,
            answer.selectedOption,
          ]),
        );

        if (answerMap.size !== totalQuestions) {
          throw new BadRequestException(
            'Duplicate answers are not allowed',
          );
        }

        let correctAnswers = 0;

        for (const question of quiz.questions) {
          const selected = answerMap.get(question.id);

          if (
            selected === undefined ||
            selected >= question.options.length
          ) {
            throw new BadRequestException(
              'Invalid quiz answer',
            );
          }

          if (selected === question.correctAnswer) {
            correctAnswers++;
          }
        }

        const rawScore =
          (correctAnswers / totalQuestions) * 100;

        const score =
          Math.round(rawScore * 100) / 100;

        const passed = rawScore >= quiz.passingScore;

        const attempt = await tx.quizAttempt.create({
          data: {
            userId,
            quizId,
            score,
            passed,
            answers:
              dto.answers as unknown as Prisma.InputJsonValue,
            totalQuestions,
            correctAnswers,
          },
        });

        let progress = null;

        if (passed) {
          progress =
            await this.learningService.completeLessonInTransaction(
              tx,
              userId,
              quiz.lessonId,
            );
        }

        return {
          attemptId: attempt.id,
          score,
          passed,
          correctAnswers,
          totalQuestions,
          passingScore: quiz.passingScore,
          message: passed
            ? 'Congratulations! You passed the quiz.'
            : 'Quiz not passed. Please try again.',
          progress,
        };
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async getAttempts(userId: string, quizId: string) {
    return this.prisma.quizAttempt.findMany({
      where: { userId, quizId },
      orderBy: { submittedAt: 'desc' },
      select: {
        id: true,
        score: true,
        passed: true,
        correctAnswers: true,
        totalQuestions: true,
        submittedAt: true,
      },
    });
  }
}
