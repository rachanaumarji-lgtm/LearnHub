
import {
  Injectable,
  OnModuleInit,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { MeiliSearch } from 'meilisearch';
import { CourseStatus } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { SearchCoursesDto } from './dto/search-courses.dto';

@Injectable()
export class SearchService implements OnModuleInit {
  private readonly client: MeiliSearch;
  private readonly indexName: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.client = new MeiliSearch({
      host: this.config.getOrThrow<string>('MEILI_HOST'),
      apiKey: this.config.getOrThrow<string>('MEILI_MASTER_KEY'),
    });

    this.indexName = this.config.get(
      'MEILI_COURSES_INDEX',
      'courses',
    );
  }

  async onModuleInit() {
    const task = await this.client
      .index(this.indexName)
      .updateSettings({
        searchableAttributes: [
          'title',
          'description',
          'category',
          'skills',
          'instructorName',
        ],

        filterableAttributes: [
          'category',
          'difficulty',
          'instructorId',
          'skills',
          'averageRating',
        ],

        sortableAttributes: [
          'averageRating',
          'enrollmentCount',
          'publishedAt',
        ],
      });

    await this.waitForTask(task.taskUid);
  }

  private async waitForTask(taskUid: number) {
    const task = await this.client.waitForTask(taskUid);

    if (task.status !== 'succeeded') {
      throw new Error(
        `Meilisearch task ${taskUid} failed`,
      );
    }
  }

  private async getDocuments(courseId?: string) {
    const courses = await this.prisma.course.findMany({
      where: {
        status: CourseStatus.PUBLISHED,
        ...(courseId ? { id: courseId } : {}),
      },

      include: {
        instructor: {
          select: {
            name: true,
          },
        },

        skills: {
          include: {
            skill: true,
          },
        },

        ratings: {
          select: {
            score: true,
          },
        },

        _count: {
          select: {
            enrollments: true,
            lessons: true,
          },
        },
      },
    });

    return courses.map((course) => ({
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      category: course.category,
      difficulty: course.difficulty,
      thumbnailUrl: course.thumbnailUrl,
      instructorId: course.instructorId,
      instructorName: course.instructor.name,

      skills: course.skills.map(
        (item) => item.skill.name,
      ),

      averageRating: course.ratings.length
        ? course.ratings.reduce(
            (sum, rating) => sum + rating.score,
            0,
          ) / course.ratings.length
        : 0,

      ratingCount: course.ratings.length,
      enrollmentCount: course._count.enrollments,
      lessonCount: course._count.lessons,

      publishedAt: (
        course.publishedAt ?? course.createdAt
      ).getTime(),
    }));
  }

  async indexCourse(courseId: string) {
    const documents = await this.getDocuments(courseId);

    if (documents.length === 0) {
      await this.removeCourse(courseId);
      return;
    }

    const task = await this.client
      .index(this.indexName)
      .addDocuments(documents, {
        primaryKey: 'id',
      });

    await this.waitForTask(task.taskUid);
  }

  async removeCourse(courseId: string) {
    const task = await this.client
      .index(this.indexName)
      .deleteDocument(courseId);

    await this.waitForTask(task.taskUid);
  }

  async reindexAll() {
    const documents = await this.getDocuments();

    const index = this.client.index(this.indexName);

    const deleteTask = await index.deleteAllDocuments();

    await this.waitForTask(deleteTask.taskUid);

    if (documents.length > 0) {
      const addTask = await index.addDocuments(
        documents,
        { primaryKey: 'id' },
      );

      await this.waitForTask(addTask.taskUid);
    }

    return {
      message: 'Course reindexing completed',
      indexedCourses: documents.length,
    };
  }

  async searchCourses(dto: SearchCoursesDto) {
    const filters: string[] = [];

    if (dto.category) {
      filters.push(
        `category = ${JSON.stringify(dto.category)}`,
      );
    }

    if (dto.difficulty) {
      filters.push(
        `difficulty = ${JSON.stringify(dto.difficulty)}`,
      );
    }

    if (dto.instructorId) {
      filters.push(
        `instructorId = ${JSON.stringify(dto.instructorId)}`,
      );
    }

    if (dto.skill) {
      filters.push(
        `skills = ${JSON.stringify(dto.skill)}`,
      );
    }

    if (dto.minRating !== undefined) {
      filters.push(
        `averageRating >= ${dto.minRating}`,
      );
    }

    const sort: string[] = [];

    if (dto.sort === 'newest') {
      sort.push('publishedAt:desc');
    }

    if (dto.sort === 'rating') {
      sort.push('averageRating:desc');
    }

    if (dto.sort === 'popular') {
      sort.push('enrollmentCount:desc');
    }

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 12;

    const result = await this.client
      .index(this.indexName)
      .search(dto.q ?? '', {
        filter: filters,
        sort,
        page,
        hitsPerPage: limit,
      });

    return {
      courses: result.hits,
      page,
      limit,
      total: result.totalHits ?? 0,
      totalPages: result.totalPages ?? 0,
      processingTimeMs: result.processingTimeMs,
    };
  }
}
