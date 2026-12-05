
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { RecommenderService } from './recommender.service';
import { RecommenderController } from './recommender.controller';
import { AuthModule } from '../auth/auth.module';
import { GoalsModule } from '../goals/goals.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    GoalsModule,
    PrismaModule,
  ],
  controllers: [RecommenderController],
  providers: [RecommenderService],
  exports: [RecommenderService],
})
export class RecommenderModule {}
