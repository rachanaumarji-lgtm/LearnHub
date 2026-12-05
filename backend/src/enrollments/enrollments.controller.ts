
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { EnrollmentsService } from './enrollments.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { JwtAuthGuard }
 from '../auth/guards/jwt-auth.guard';

@Controller('enrollments')
@UseGuards(JwtAuthGuard)
export class EnrollmentsController {
  constructor(
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

 @Post()
@UseGuards(RolesGuard)
@Roles(Role.STUDENT)
enroll(
    @Req() req: { user: { id: string } },
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.enrollmentsService.enroll(
      req.user.id,
      dto.courseId,
    );
  }

  @Get('me')
  findMyEnrollments(
    @Req() req: { user: { id: string } },
  ) {
    return this.enrollmentsService.findMyEnrollments(
      req.user.id,
    );
  }

  @Get('status/:courseId')
  getEnrollmentStatus(
    @Req() req: { user: { id: string } },
    @Param('courseId', ParseUUIDPipe)
    courseId: string,
  ) {
    return this.enrollmentsService.getEnrollmentStatus(
      req.user.id,
      courseId,
    );
  }
}
