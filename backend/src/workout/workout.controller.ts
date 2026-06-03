import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { WorkoutService } from './workout.service';

@ApiTags('workouts')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller()
export class WorkoutController {
  constructor(private workout: WorkoutService) {}

  @Get('me/workout-plan')
  async getMyPlan(@CurrentUser() user: JwtPayload): Promise<unknown> {
    return this.workout.getMemberActivePlan(user.tenantId, user.sub);
  }

  @Post('me/workout-logs')
  async logWorkout(@CurrentUser() user: JwtPayload, @Body() body: unknown): Promise<unknown> {
    return this.workout.logWorkout(user.tenantId, user.sub, body);
  }

  @Get('members/:memberId/workout-logs')
  async getMemberLogs(
    @CurrentUser() user: JwtPayload,
    @Param('memberId') memberId: string,
  ): Promise<unknown> {
    return this.workout.getMemberLogs(user.tenantId, memberId);
  }
}
