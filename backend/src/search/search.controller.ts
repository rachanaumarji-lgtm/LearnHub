
import {
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { Role } from '@prisma/client';

import { SearchService } from './search.service';
import { SearchCoursesDto } from './dto/search-courses.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('search')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
  ) {}

  @Get('courses')
  searchCourses(@Query() dto: SearchCoursesDto) {
    return this.searchService.searchCourses(dto);
  }

  @Post('reindex')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  reindex() {
    return this.searchService.reindexAll();
  }
}
