
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { SearchModule } from '../search/search.module';
import { AnalyticsModule } from '../analytics/analytics.module';
import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { JobsService } from './jobs.service';
import { RecommenderProcessor } from './recommender.processor';
import { RecommenderModule } from '../recommender/recommender.module';
import { PrismaModule } from '../prisma/prisma.module';
import { JobsController } from './jobs.controller';
import { AuthModule } from '../auth/auth.module';
@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    RecommenderModule,
    SearchModule,
AnalyticsModule,
AuthModule,

    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>(
            'REDIS_HOST',
            'localhost',
          ),
          port: Number(
            config.get('REDIS_PORT', 6379),
          ),
          password: config.getOrThrow<string>(
            'REDIS_PASSWORD',
          ),
          maxRetriesPerRequest: null,
        },
      }),
    }),

    BullModule.registerQueue({
      name: 'recommender',
    }),
  ],

  providers: [
    JobsService,
    RecommenderProcessor,
  ],

  exports: [
    JobsService,
  ],

  controllers: [JobsController],
})
export class JobsModule {}
