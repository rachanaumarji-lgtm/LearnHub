import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';
import { SearchModule } from './search/search.module';
import { InteractionsModule } from './interactions/interactions.module';
import { RecommenderModule } from './recommender/recommender.module';
import { JobsModule } from './jobs/jobs.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { LearningModule } from './learning/learning.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { GoalsModule } from './goals/goals.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { APP_GUARD } from '@nestjs/core';

import {
  ThrottlerModule,
  ThrottlerGuard,
} from '@nestjs/throttler';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    CoursesModule,
    SearchModule,
    InteractionsModule,
    RecommenderModule,
    JobsModule,
    EnrollmentsModule,
    LearningModule,
    QuizzesModule,
    GoalsModule,
    AnalyticsModule,
    ThrottlerModule.forRoot([
  {
    ttl: 60000,
    limit: 120,
  },
]),
  ],
  controllers: [AppController],
  providers: [AppService, {
  provide: APP_GUARD,
  useClass: ThrottlerGuard,
}, ],
})
export class AppModule {}