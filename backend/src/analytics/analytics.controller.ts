
import {
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';

import { Role } from '@prisma/client';

import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
  ) {}

  @Get('overview')
  getOverview() {
    return this.analyticsService.getOverview();
  }

  @Get('popular-courses')
  getPopularCourses() {
    return this.analyticsService.getPopularCourses();
  }

  @Get('history')
  getHistory() {
    return this.analyticsService.getHistory();
  }

  @Get('jobs')
  getJobs() {
    return this.analyticsService.getJobs();
  }

  @Post('snapshot')
  createSnapshot() {
    return this.analyticsService.createSnapshot();
  }
}
