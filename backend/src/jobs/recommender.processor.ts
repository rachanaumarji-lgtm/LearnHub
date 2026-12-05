
import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';
import { RecommenderService } from '../recommender/recommender.service';
import { SearchService } from '../search/search.service';
import { AnalyticsService } from '../analytics/analytics.service';

@Processor('recommender')
export class RecommenderProcessor extends WorkerHost {
  private readonly logger = new Logger(
    RecommenderProcessor.name,
  );

  constructor(
    private readonly recommender: RecommenderService,
    private readonly prisma: PrismaService,
    private readonly search: SearchService,
    private readonly analytics: AnalyticsService,
  ) {
    super();
  }

  async process(job: Job) {
    if (job.name !== 'refresh-recommendations') {
      throw new Error(`Unknown job: ${job.name}`);
    }

    const execution =
      await this.prisma.jobExecution.create({
        data: {
          jobName: job.name,
          status: 'RUNNING',
        },
      });

    try {
      const recommendations =
        await this.recommender.refresh();

      const search =
        await this.search.reindexAll();

      const analytics =
        await this.analytics.createSnapshot();

      await this.prisma.jobExecution.update({
        where: { id: execution.id },

        data: {
          status: 'SUCCESS',
          completedAt: new Date(),
        },
      });

      this.logger.log(
        'Nightly maintenance completed successfully',
      );

      return {
        recommendations,
        search,
        analytics,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      await this.prisma.jobExecution.update({
        where: { id: execution.id },

        data: {
          status: 'FAILED',
          completedAt: new Date(),
          error: message,
        },
      });

      this.logger.error(message);

      throw error;
    }
  }
}
