
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  private percentage(part: number, total: number) {
    return total
      ? Math.round((part / total) * 10000) / 100
      : 0;
  }

  async getOverview() {
    const since = new Date(
      Date.now() - 30 * 24 * 60 * 60 * 1000,
    );

    const [
      totalStudents,
      totalCourses,
      activeUsers,
      totalEnrollments,
      completedEnrollments,
      totalAttempts,
      passedAttempts,
      quizScores,
      ratings,
      impressions,
      clicks,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { role: 'STUDENT' },
      }),

      this.prisma.course.count({
        where: { status: 'PUBLISHED' },
      }),

      this.prisma.interaction.findMany({
        where: {
          createdAt: { gte: since },
          user: { role: 'STUDENT' },
        },
        distinct: ['userId'],
        select: { userId: true },
      }),

      this.prisma.enrollment.count({
        where: {
          status: { not: 'CANCELLED' },
        },
      }),

      this.prisma.enrollment.count({
        where: { status: 'COMPLETED' },
      }),

      this.prisma.quizAttempt.count(),

      this.prisma.quizAttempt.count({
        where: { passed: true },
      }),

      this.prisma.quizAttempt.aggregate({
        _avg: { score: true },
      }),

      this.prisma.rating.aggregate({
        _avg: { score: true },
      }),

      this.prisma.interaction.count({
        where: {
          type: 'RECOMMENDATION_IMPRESSION',
        },
      }),

      this.prisma.interaction.count({
        where: {
          type: 'RECOMMENDATION_CLICK',
        },
      }),
    ]);

    return {
      totalStudents,
      totalCourses,
      activeLearners: activeUsers.length,
      totalEnrollments,

      completionRate: this.percentage(
        completedEnrollments,
        totalEnrollments,
      ),

      quizPassRate: this.percentage(
        passedAttempts,
        totalAttempts,
      ),

      averageQuizScore: Number(
        (quizScores._avg.score ?? 0).toFixed(2),
      ),

      averageRating: Number(
        (ratings._avg.score ?? 0).toFixed(2),
      ),

      recommendationCTR: this.percentage(
        clicks,
        impressions,
      ),
    };
  }

  async getPopularCourses() {
    const courses = await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },

      select: {
        id: true,
        title: true,
        category: true,

        enrollments: {
          where: {
            status: { not: 'CANCELLED' },
          },
          select: { status: true },
        },

        ratings: {
          select: { score: true },
        },
      },
    });

    return courses
      .map((course) => {
        const completed = course.enrollments.filter(
          (item) => item.status === 'COMPLETED',
        ).length;

        const averageRating = course.ratings.length
          ? course.ratings.reduce(
              (sum, rating) => sum + rating.score,
              0,
            ) / course.ratings.length
          : 0;

        return {
          id: course.id,
          title: course.title,
          category: course.category,
          enrollmentCount: course.enrollments.length,
          completedCount: completed,

          completionRate: this.percentage(
            completed,
            course.enrollments.length,
          ),

          averageRating: Number(
            averageRating.toFixed(2),
          ),
        };
      })
      .sort(
        (a, b) =>
          b.enrollmentCount - a.enrollmentCount,
      )
      .slice(0, 10);
  }

  async createSnapshot() {
    const overview = await this.getOverview();

    const date = new Date();

    date.setUTCHours(0, 0, 0, 0);

    return this.prisma.analyticsSnapshot.upsert({
      where: { date },

      create: {
        date,
        ...overview,
      },

      update: overview,
    });
  }

  async getHistory() {
    const snapshots =
      await this.prisma.analyticsSnapshot.findMany({
        orderBy: { date: 'desc' },
        take: 30,
      });

    return snapshots.reverse();
  }

  async getJobs() {
    return this.prisma.jobExecution.findMany({
      orderBy: { startedAt: 'desc' },
      take: 30,
    });
  }
}
