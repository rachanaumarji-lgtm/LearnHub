
import {
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';

import { Role } from '@prisma/client';

import { JobsService } from './jobs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('jobs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class JobsController {
  constructor(
    private readonly jobsService: JobsService,
  ) {}

  @Post('refresh')
  refresh() {
    return this.jobsService.triggerRefresh();
  }
}
