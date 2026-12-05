
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import {
  CourseStatus,
  EnrollmentStatus,
  InteractionType,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EnrollmentsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async enroll(userId: string, courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        status: CourseStatus.PUBLISHED,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
      });

      if (
        existing &&
        existing.status !== EnrollmentStatus.CANCELLED
      ) {
        throw new ConflictException(
          'You are already enrolled in this course',
        );
      }

      const enrollment = existing
        ? await tx.enrollment.update({
            where: { id: existing.id },
            data: {
              status: EnrollmentStatus.ACTIVE,
              enrolledAt: new Date(),
              completedAt: null,
            },
          })
        : await tx.enrollment.create({
            data: {
              userId,
              courseId,
              status: EnrollmentStatus.ACTIVE,
            },
          });

      await tx.interaction.create({
        data: {
          userId,
          courseId,
          type: InteractionType.ENROLL,
        },
      });

      return {
        message: 'Successfully enrolled in course',
        enrollment,
      };
    });
  }

  async findMyEnrollments(userId: string) {
    const enrollments =
      await this.prisma.enrollment.findMany({
        where: {
          userId,
          status: {
            not: EnrollmentStatus.CANCELLED,
          },
        },
        include: {
          course: {
            include: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                },
              },
              lessons: {
                select: {
                  id: true,
                  progress: {
                    where: {
                      userId,
                      completed: true,
                    },
                    select: {
                      id: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          enrolledAt: 'desc',
        },
      });

    return enrollments.map((enrollment) => {
      const { lessons, ...course } =
        enrollment.course;

      const totalLessons = lessons.length;

      const completedLessons = lessons.filter(
        (lesson) => lesson.progress.length > 0,
      ).length;

      const progressPercentage =
        totalLessons === 0
          ? 0
          : Math.round(
              (completedLessons / totalLessons) * 100,
            );

      return {
        ...enrollment,
        course,
        totalLessons,
        completedLessons,
        progressPercentage,
      };
    });
  }

  async getEnrollmentStatus(
    userId: string,
    courseId: string,
  ) {
    const enrollment =
      await this.prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
      });

    return {
      enrolled: Boolean(
        enrollment &&
          enrollment.status !==
            EnrollmentStatus.CANCELLED,
      ),
      enrollment,
    };
  }
}
