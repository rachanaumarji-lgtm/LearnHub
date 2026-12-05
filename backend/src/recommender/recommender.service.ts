
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  NotFoundException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

export interface RecommendedCourse {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: string;
  thumbnailUrl: string | null;
  instructorId: string;
  instructorName: string;
  skills: string[];
  skillIds: string[];
  averageRating: number;
  enrollmentCount: number;
  score: number;
  reason: string;
  matchedSkillIds?: string[];
skillCoverage?: number;
}

export interface RecommendationResponse {
  userId?: string;
  courseId?: string;
  count: number;
  recommendations: RecommendedCourse[];
}

export interface RefreshResponse {
  message: string;
  courses: number;
  interactions: number;
  enrollments: number;
}

@Injectable()
export class RecommenderService {
  private readonly logger = new Logger(
    RecommenderService.name,
  );

  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly config: ConfigService,
  ) {
    this.baseUrl = this.config
      .getOrThrow<string>('RECOMMENDER_URL')
      .replace(/\/+$/, '');

    this.apiKey = this.config.getOrThrow<string>(
      'RECOMMENDER_API_KEY',
    );
  }

  
  private async request<T>(
    path: string,
    method: 'GET' | 'POST' = 'GET',
    timeout = 10000,
    body?: unknown,
  ): Promise<T> {
    try {
      const response = await fetch(
        `${this.baseUrl}${path}`,
        {
          method,
          headers: {
            'X-Internal-Key': this.apiKey,
            Accept: 'application/json',
            ...(body !== undefined
              ? { 'Content-Type': 'application/json' }
              : {}),
          },
          body:
            body !== undefined
              ? JSON.stringify(body)
              : undefined,
          signal: AbortSignal.timeout(timeout),
        },
        
      );

      if (response.status === 404) {
        throw new NotFoundException(
          'Recommendation resource not found',
        );
        
      }

      if (!response.ok) {
        throw new ServiceUnavailableException(
          'Recommendation service unavailable',
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        error instanceof Error
          ? error.message
          : String(error),
      );

      throw new ServiceUnavailableException(
        'Recommendation service unavailable',
      );
    }
  }


  async getRecommendations(
    userId: string,
    limit = 10,
  ) {
    return this.request<RecommendationResponse>(
      `/recommendations/${encodeURIComponent(userId)}?limit=${limit}`,
    );
  }

  async getSimilarCourses(
    courseId: string,
    limit = 5,
  ) {
    return this.request<RecommendationResponse>(
      `/similar/${encodeURIComponent(courseId)}?limit=${limit}`,
    );
  }

  async getPopularCourses(limit = 10) {
    return this.request<RecommendationResponse>(
      `/popular?limit=${limit}`,
    );
  }

  async refresh() {
    return this.request<RefreshResponse>(
      '/refresh',
      'POST',
      120000,
    );
  }

  async health() {
    return this.request<{
      status: string;
      courses: number;
    }>('/health');
  }

  getSkillGapRecommendations(
    userId: string,
    missingSkillIds: string[],
    excludedCourseIds: string[],
    limit = 10,
  ) {
    return this.request<RecommendationResponse>(
      '/skill-gap',
      'POST',
      10000,
      {
        userId,
        missingSkillIds,
        excludedCourseIds,
        limit,
      },
    );
  }

}
