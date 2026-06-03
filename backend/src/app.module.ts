import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { GymModule } from './gym/gym.module';
import { WorkoutModule } from './workout/workout.module';
import { NutritionModule } from './nutrition/nutrition.module';
import { ProgressModule } from './progress/progress.module';
import { AiModule } from './ai/ai.module';
import { PaymentsModule } from './payments/payments.module';
import { NotificationsModule } from './notifications/notifications.module';
import { JobsModule } from './jobs/jobs.module';
import { PrismaModule } from './common/prisma.module';
import { TenantModule } from './common/tenant/tenant.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { TenantContextInterceptor } from './common/tenant/tenant.interceptor';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { configValidation } from './config/config.validation';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: configValidation }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    TenantModule,
    AuthModule,
    GymModule,
    WorkoutModule,
    NutritionModule,
    ProgressModule,
    AiModule,
    PaymentsModule,
    NotificationsModule,
    JobsModule,
  ],
  providers: [
    // Global filter — uniform error envelopes
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    // Global guards — order matters (throttle → JWT → RBAC)
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Global interceptor — pins tenant context to the request after auth
    { provide: APP_INTERCEPTOR, useClass: TenantContextInterceptor },
  ],
})
export class AppModule {}
