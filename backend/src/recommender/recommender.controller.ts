
import {
  Controller,
  Get,
  Query,
  Param,
  Req,
  UseGuards,
  ParseIntPipe,
  ParseUUIDPipe,
  DefaultValuePipe,
  BadRequestException,
} from '@nestjs/common';

import { RecommenderService } from './recommender.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GoalsService } from '../goals/goals.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller('recommendations')
export class RecommenderController {
  constructor(
    private readonly recommender: RecommenderService,
    private readonly goalsService: GoalsService,
    private readonly prisma: PrismaService,
  ) {}

  private validateLimit(limit: number) {
    if (limit < 1 || limit > 50) {
      throw new BadRequestException(
        'Limit must be between 1 and 50',
      );
    }

    return limit;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMyRecommendations(
    @Req() req: { user: { id: string } },
    @Query(
      'limit',
      new DefaultValuePipe(10),
      ParseIntPipe,
    )
    limit: number,
  ) {
    return this.recommender.getRecommendations(
      req.user.id,
      this.validateLimit(limit),
    );
  }

  @Get('popular')
  getPopular(
    @Query(
      'limit',
      new DefaultValuePipe(10),
      ParseIntPipe,
    )
    limit: number,
  ) {
    return this.recommender.getPopularCourses(
      this.validateLimit(limit),
    );
  }

  @Get('similar/:courseId')
  getSimilar(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Query(
      'limit',
      new DefaultValuePipe(5),
      ParseIntPipe,
    )
    limit: number,
  ) {
    return this.recommender.getSimilarCourses(
      courseId,
      this.validateLimit(limit),
    );
  }

  @Get('skill-gap/:goalId')
  @UseGuards(JwtAuthGuard)
  async getSkillGap(
    @Req() req: { user: { id: string } },
    @Param('goalId', ParseUUIDPipe) goalId: string,
    @Query(
      'limit',
      new DefaultValuePipe(10),
      ParseIntPipe,
    )
    limit: number,
  ) {
    this.validateLimit(limit);

    const goal = await this.goalsService.getGoal(
      req.user.id,
      goalId,
    );

    const missingSkillIds = goal.missingSkills.map(
      (skill) => skill.id,
    );

    if (missingSkillIds.length === 0) {
      return {
        goalId,
        count: 0,
        recommendations: [],
        message: 'All target skills acquired',
      };
    }

    const completedCourses =
      await this.prisma.enrollment.findMany({
        where: {
          userId: req.user.id,
          status: 'COMPLETED',
        },
        select: { courseId: true },
      });

    const response =
      await this.recommender.getSkillGapRecommendations(
        req.user.id,
        missingSkillIds,
        completedCourses.map((item) => item.courseId),
        limit,
      );

    return {
      ...response,
      goalId,
    };
  }
}
