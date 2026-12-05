
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateGoalDto } from './dto/create-goal.dto';

@Injectable()
export class GoalsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSkills() {
    return this.prisma.skill.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createGoal(userId: string, dto: CreateGoalDto) {
    const skills = await this.prisma.skill.findMany({
      where: {
        id: { in: dto.skillIds },
      },
    });

    if (skills.length !== dto.skillIds.length) {
      throw new BadRequestException(
        'One or more skills are invalid',
      );
    }

    return this.prisma.learningGoal.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        skills: {
          create: dto.skillIds.map((skillId) => ({
            skillId,
          })),
        },
      },
      include: {
        skills: {
          include: { skill: true },
        },
      },
    });
  }

  async getAcquiredSkillIds(userId: string) {
    const completedCourses =
      await this.prisma.enrollment.findMany({
        where: {
          userId,
          status: 'COMPLETED',
        },
        select: {
          course: {
            select: {
              skills: {
                select: { skillId: true },
              },
            },
          },
        },
      });

    return [
      ...new Set(
        completedCourses.flatMap((item) =>
          item.course.skills.map((skill) => skill.skillId),
        ),
      ),
    ];
  }

  async getGoals(userId: string) {
    const goals = await this.prisma.learningGoal.findMany({
      where: { userId },
      include: {
        skills: {
          include: { skill: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const acquiredIds = new Set(
      await this.getAcquiredSkillIds(userId),
    );

    return goals.map((goal) => {
      const targetSkills = goal.skills.map(
        (item) => item.skill,
      );

      const acquiredSkills = targetSkills.filter(
        (skill) => acquiredIds.has(skill.id),
      );

      const missingSkills = targetSkills.filter(
        (skill) => !acquiredIds.has(skill.id),
      );

      return {
        ...goal,
        targetSkills,
        acquiredSkills,
        missingSkills,
        progressPercentage: targetSkills.length
          ? Math.round(
              (acquiredSkills.length /
                targetSkills.length) *
                100,
            )
          : 0,
      };
    });
  }

  async getGoal(userId: string, goalId: string) {
    const goals = await this.getGoals(userId);

    const goal = goals.find(
      (item) => item.id === goalId,
    );

    if (!goal) {
      throw new NotFoundException('Learning goal not found');
    }

    return goal;
  }

  async deleteGoal(userId: string, goalId: string) {
    const result =
      await this.prisma.learningGoal.deleteMany({
        where: {
          id: goalId,
          userId,
        },
      });

    if (result.count === 0) {
      throw new NotFoundException('Learning goal not found');
    }

    return {
      message: 'Learning goal deleted',
    };
  }
}
