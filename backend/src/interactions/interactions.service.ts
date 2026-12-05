
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import {
  InteractionType,
  CourseStatus,
  EnrollmentStatus,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { QueryInteractionsDto } from './dto/query-interactions.dto';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async create(
    userId: string,
    dto: CreateInteractionDto,
  ) {
    let courseId = dto.courseId;

    if (
      dto.type === InteractionType.START_LESSON &&
      !dto.lessonId
    ) {
      throw new BadRequestException(
        'lessonId is required for START_LESSON',
      );
    }

    if (dto.lessonId) {
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: dto.lessonId },
      });

      if (!lesson) {
        throw new NotFoundException('Lesson not found');
      }

      if (courseId && courseId !== lesson.courseId) {
        throw new BadRequestException(
          'Lesson does not belong to this course',
        );
      }

      courseId = lesson.courseId;

      if (
        dto.type === InteractionType.START_LESSON &&
        !lesson.isPreview
      ) {
        const enrollment =
          await this.prisma.enrollment.findFirst({
            where: {
              userId,
              courseId,
              status: {
                in: [
                  EnrollmentStatus.ACTIVE,
                  EnrollmentStatus.COMPLETED,
                ],
              },
            },
          });

        if (!enrollment) {
          throw new ForbiddenException(
            'Enrollment is required',
          );
        }
      }
    }

    if (
      dto.type !== InteractionType.SEARCH &&
      !courseId
    ) {
      throw new BadRequestException(
        'courseId is required',
      );
    }

    if (courseId) {
      const course = await this.prisma.course.findFirst({
        where: {
          id: courseId,
          status: CourseStatus.PUBLISHED,
        },
      });

      if (!course) {
        throw new NotFoundException(
          'Published course not found',
        );
      }
    }

    if (
      dto.type === InteractionType.SEARCH &&
      (
        typeof dto.metadata?.query !== 'string' ||
        !dto.metadata.query.trim() ||
        dto.metadata.query.length > 200
      )
    ) {
      throw new BadRequestException(
        'A valid search query is required',
      );
    }

    if (
      dto.metadata &&
      JSON.stringify(dto.metadata).length > 4096
    ) {
      throw new BadRequestException(
        'Metadata is too large',
      );
    }

    return this.record(
      userId,
      dto.type,
      courseId,
      dto.lessonId,
      dto.metadata,
    );
  }

  async record(
    userId: string,
    type: InteractionType,
    courseId?: string,
    lessonId?: string,
    metadata?: Record<string, unknown>,
  ) {
    return this.prisma.interaction.create({
      data: {
        userId,
        type,
        courseId,
        lessonId,
        metadata: metadata as
          | Prisma.InputJsonValue
          | undefined,
      },
    });
  }

  async findMyInteractions(
    userId: string,
    query: QueryInteractionsDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.InteractionWhereInput = {
      userId,
      ...(query.type && { type: query.type }),
    };

    const [interactions, total] =
      await this.prisma.$transaction([
        this.prisma.interaction.findMany({
          where,
          orderBy: {
            createdAt: 'desc',
          },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
            lesson: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        }),

        this.prisma.interaction.count({
          where,
        }),
      ]);

    return {
      interactions,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }
}
