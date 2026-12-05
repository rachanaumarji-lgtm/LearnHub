
import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';

import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(
    JobsService.name,
  );

  constructor(
    @InjectQueue('recommender')
    private readonly recommenderQueue: Queue,

    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const cron = this.config.get<string>(
      'RECOMMENDER_REFRESH_CRON',
      '0 2 * * *',
    );

    const timezone = this.config.get<string>(
      'RECOMMENDER_REFRESH_TIMEZONE',
      'Asia/Kolkata',
    );

    await this.recommenderQueue.upsertJobScheduler(
      'nightly-recommender-refresh',
      {
        pattern: cron,
        tz: timezone,
      },
      {
        name: 'refresh-recommendations',
        data: {},
        opts: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );

    this.logger.log(
      `Nightly recommendation refresh scheduled: ${cron} (${timezone})`,
    );
  }

  async triggerRefresh() {
    const job = await this.recommenderQueue.add(
      'refresh-recommendations',
      {},
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );

    return {
      message: 'Recommendation refresh queued',
      jobId: job.id,
    };
  }
}
