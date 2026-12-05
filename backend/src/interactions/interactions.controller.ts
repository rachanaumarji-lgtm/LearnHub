
import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { InteractionsService } from './interactions.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { QueryInteractionsDto } from './dto/query-interactions.dto';

@Controller('interactions')
@UseGuards(JwtAuthGuard)
export class InteractionsController {
  constructor(
    private readonly interactionsService: InteractionsService,
  ) {}

  @Post()
  create(
    @Req() req: { user: { id: string } },
    @Body() dto: CreateInteractionDto,
  ) {
    return this.interactionsService.create(
      req.user.id,
      dto,
    );
  }

  @Get('me')
  findMyInteractions(
    @Req() req: { user: { id: string } },
    @Query() query: QueryInteractionsDto,
  ) {
    return this.interactionsService.findMyInteractions(
      req.user.id,
      query,
    );
  }
}
