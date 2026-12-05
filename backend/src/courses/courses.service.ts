
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { CourseStatus, Role, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service';
import { SearchService } from '../search/search.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly searchService: SearchService,
  ) {}

  private async checkOwnership(
    courseId: string,
    userId: string,
    role: Role,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (
      course.instructorId !== userId &&
      role !== Role.ADMIN
    ) {
      throw new ForbiddenException('Access denied');
    }

    return course;
  }

  private async validateSkills(skillIds: string[]) {
    const count = await this.prisma.skill.count({
      where: {
        id: { in: skillIds },
      },
    });

    if (count !== skillIds.length) {
      throw new BadRequestException('Invalid skill IDs');
    }
  }

  async create(
    dto: CreateCourseDto,
    instructorId: string,
  ) {
    const { skillIds, ...data } = dto;

    if (skillIds?.length) {
      await this.validateSkills(skillIds);
    }

    const slug =
      (dto.title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'course') +
      '-' +
      randomUUID().slice(0, 8);

    return this.prisma.course.create({
      data: {
        ...data,
        slug,
        instructorId,
        status: CourseStatus.DRAFT,
        skills: {
          create: (skillIds ?? []).map((skillId) => ({
            skillId,
          })),
        },
      },
    });
  }

  async findAll() {
    return this.prisma.course.findMany({
      where: {
        status: CourseStatus.PUBLISHED,
      },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
          },
        },
        skills: {
          include: {
            skill: true,
          },
        },
        _count: {
          select: {
            lessons: true,
            enrollments: true,
            ratings: true,
          },
        },
      },
      orderBy: {
        publishedAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        status: CourseStatus.PUBLISHED,
      },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            bio: true,
          },
        },
        skills: {
          include: {
            skill: true,
          },
        },
        lessons: {
          orderBy: {
            position: 'asc',
          },
          select: {
            id: true,
            title: true,
            description: true,
            duration: true,
            position: true,
            isPreview: true,
          },
        },
        ratings: {
          select: {
            score: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  async update(
    id: string,
    dto: UpdateCourseDto,
    userId: string,
    role: Role,
  ) {
    const existing = await this.checkOwnership(
      id,
      userId,
      role,
    );

    const { skillIds, status, ...data } = dto;

    if (skillIds !== undefined) {
      await this.validateSkills(skillIds);
    }

    if (status === CourseStatus.PUBLISHED) {
      const lessonCount = await this.prisma.lesson.count({
        where: { courseId: id },
      });

      if (lessonCount === 0) {
        throw new BadRequestException(
          'Add at least one lesson before publishing',
        );
      }
    }

    const course = await this.prisma.course.update({
      where: { id },
      data: {
        ...data,
        ...(status !== undefined ? { status } : {}),

        ...(status === CourseStatus.PUBLISHED &&
        !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),

        ...(skillIds !== undefined
          ? {
              skills: {
                deleteMany: {},
                create: skillIds.map((skillId) => ({
                  skillId,
                })),
              },
            }
          : {}),
      },
    });

    await this.searchService.indexCourse(id);

    return course;
  }

  async remove(
    id: string,
    userId: string,
    role: Role,
  ) {
    await this.checkOwnership(id, userId, role);

    await this.prisma.course.update({
      where: { id },
      data: {
        status: CourseStatus.ARCHIVED,
      },
    });

    await this.searchService.removeCourse(id);

    return {
      message: 'Course archived successfully',
    };
  }

  async addLesson(
    courseId: string,
    dto: CreateLessonDto,
    userId: string,
    role: Role,
  ) {
    const course = await this.checkOwnership(
      courseId,
      userId,
      role,
    );

    let lesson;

    try {
      lesson = await this.prisma.lesson.create({
        data: {
          ...dto,
          courseId,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A lesson already exists at this position',
        );
      }

      throw error;
    }

    if (course.status === CourseStatus.PUBLISHED) {
      await this.searchService.indexCourse(courseId);
    }

    return lesson;
  }

  async findMyCourses(
    userId: string,
    role: Role,
  ) {
    return this.prisma.course.findMany({
      where:
        role === Role.ADMIN
          ? {}
          : { instructorId: userId },

      include: {
        _count: {
          select: {
            lessons: true,
            enrollments: true,
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

