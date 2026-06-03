import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class WorkoutService {
  constructor(private prisma: PrismaService) {}

  async getMemberActivePlan(tenantId: string, userId: string): Promise<unknown> {
    const member = await this.prisma.member.findFirst({ where: { tenantId, userId } });
    if (!member) return { data: null };

    const assignment = await this.prisma.workoutAssignment.findFirst({
      where: { tenantId, memberId: member.id, isActive: true },
      include: { workoutPlan: { include: { items: { include: { exercise: true } } } } },
    });
    return { data: assignment?.workoutPlan ?? null };
  }

  async logWorkout(tenantId: string, userId: string, body: unknown): Promise<unknown> {
    // Full implementation in Ticket 6
    return { data: { tenantId, userId, body, status: 'logged' } };
  }

  async getMemberLogs(tenantId: string, memberId: string): Promise<unknown> {
    const logs = await this.prisma.workoutLog.findMany({
      where: { tenantId, memberId },
      include: { exerciseLogs: true },
      orderBy: { loggedAt: 'desc' },
      take: 30,
    });
    return { data: logs };
  }
}
