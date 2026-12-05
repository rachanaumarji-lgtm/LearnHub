
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import {
  Prisma,
  EnrollmentStatus,
  CourseStatus,
  InteractionType,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProgressDto } from './dto/update-progress.dto';

@Injectable()
export class LearningService {
  constructor(private readonly prisma: PrismaService) {}

  async checkAccess(
    userId: string,
    courseId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const enrollment = await db.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
      include: {
        course: { select: { status: true } },
      },
    });

    if (
      !enrollment ||
      enrollment.status === EnrollmentStatus.CANCELLED ||
      enrollment.course.status !== CourseStatus.PUBLISHED
    ) {
      throw new ForbiddenException(
        'You must be enrolled in an available course',
      );
    }

    return enrollment;
  }

  async getCourse(userId: string, courseId: string) {
    await this.checkAccess(userId, courseId);

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        instructor: {
          select: { id: true, name: true },
        },
        lessons: {
          orderBy: { position: 'asc' },
          include: {
            progress: {
              where: { userId },
            },
            quiz: {
              select: {
                id: true,
                title: true,
                passingScore: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const totalLessons = course.lessons.length;
    const completedLessons = course.lessons.filter(
      (lesson) => lesson.progress.some((p) => p.completed),
    ).length;

    return {
      ...course,
      totalLessons,
      completedLessons,
      progressPercentage: totalLessons
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0,
    };
  }

  async updateProgress(
    userId: string,
    lessonId: string,
    dto: UpdateProgressDto,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    await this.checkAccess(userId, lesson.courseId);

    if (
      lesson.duration > 0 &&
      ((dto.watchTime ?? 0) > lesson.duration ||
        (dto.lastPosition ?? 0) > lesson.duration)
    ) {
      throw new BadRequestException(
        'Progress exceeds lesson duration',
      );
    }

    return this.prisma.progress.upsert({
      where: {
        userId_lessonId: { userId, lessonId },
      },
      create: {
        userId,
        lessonId,
        watchTime: dto.watchTime ?? 0,
        lastPosition: dto.lastPosition ?? 0,
      },
      update: {
        watchTime: dto.watchTime ?? undefined,
        lastPosition: dto.lastPosition ?? undefined,
      },
    });
  }

  async completeLessonInTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
    lessonId: string,
  ) {
    const lesson = await tx.lesson.findUnique({
      where: { id: lessonId },
      include: { quiz: true },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const enrollment = await this.checkAccess(
      userId,
      lesson.courseId,
      tx,
    );

    if (lesson.quiz) {
      const passedAttempt = await tx.quizAttempt.findFirst({
        where: {
          userId,
          quizId: lesson.quiz.id,
          passed: true,
        },
      });

      if (!passedAttempt) {
        throw new BadRequestException(
          'Pass the lesson quiz before completing this lesson',
        );
      }
    }

    const existing = await tx.progress.findUnique({
      where: {
        userId_lessonId: { userId, lessonId },
      },
    });

    if (!existing?.completed) {
      await tx.progress.upsert({
        where: {
          userId_lessonId: { userId, lessonId },
        },
        create: {
          userId,
          lessonId,
          completed: true,
          completedAt: new Date(),
        },
        update: {
          completed: true,
          completedAt: new Date(),
        },
      });

      await tx.interaction.create({
        data: {
          userId,
          lessonId,
          courseId: lesson.courseId,
          type: InteractionType.COMPLETE_LESSON,
        },
      });
    }

    const totalLessons = await tx.lesson.count({
      where: { courseId: lesson.courseId },
    });

    const completedLessons = await tx.progress.count({
      where: {
        userId,
        completed: true,
        lesson: { courseId: lesson.courseId },
      },
    });

    const courseCompleted =
      totalLessons > 0 && completedLessons === totalLessons;

    if (
      courseCompleted &&
      enrollment.status !== EnrollmentStatus.COMPLETED
    ) {
      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: {
          status: EnrollmentStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      await tx.interaction.create({
        data: {
          userId,
          courseId: lesson.courseId,
          type: InteractionType.COMPLETE_COURSE,
        },
      });
    }

    return {
      message: 'Lesson completed',
      lessonCompleted: true,
      courseCompleted,
      totalLessons,
      completedLessons,
      progressPercentage: totalLessons
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0,
    };
  }

  async completeLesson(userId: string, lessonId: string) {
    return this.prisma.$transaction(
      (tx) =>
        this.completeLessonInTransaction(tx, userId, lessonId),
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }
}
