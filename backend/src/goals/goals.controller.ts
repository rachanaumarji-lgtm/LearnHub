
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { GoalsService } from './goals.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('goals')
@UseGuards(JwtAuthGuard)
export class GoalsController {
  constructor(
    private readonly goalsService: GoalsService,
  ) {}

  @Get('skills')
  getSkills() {
    return this.goalsService.getSkills();
  }

  @Get()
  getGoals(@Req() req: { user: { id: string } }) {
    return this.goalsService.getGoals(req.user.id);
  }

  @Post()
  createGoal(
    @Req() req: { user: { id: string } },
    @Body() dto: CreateGoalDto,
  ) {
    return this.goalsService.createGoal(
      req.user.id,
      dto,
    );
  }

  @Get(':goalId')
  getGoal(
    @Req() req: { user: { id: string } },
    @Param('goalId', ParseUUIDPipe) goalId: string,
  ) {
    return this.goalsService.getGoal(
      req.user.id,
      goalId,
    );
  }

  @Delete(':goalId')
  deleteGoal(
    @Req() req: { user: { id: string } },
    @Param('goalId', ParseUUIDPipe) goalId: string,
  ) {
    return this.goalsService.deleteGoal(
      req.user.id,
      goalId,
    );
  }
}
