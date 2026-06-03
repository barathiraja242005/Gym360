import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { Role } from '@gymsync/shared';
import { TenantContextService } from './tenant-context';
import { JwtPayload } from '../decorators/current-user.decorator';

/**
 * After JWT auth runs, extract tenant_id from the JWT and pin it to the
 * request-scoped TenantContextService. Repositories use this for scoping.
 */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TenantContextInterceptor.name);

  constructor(private tenantCtx: TenantContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request & { user?: JwtPayload }>();

    if (req.user) {
      const isSuperAdmin = req.user.role === Role.SUPER_ADMIN;
      this.tenantCtx.set({
        tenantId: isSuperAdmin ? null : req.user.tenantId,
        isSuperAdmin,
      });

      this.logger.debug(
        `Request scoped to tenant=${req.user.tenantId ?? 'NONE'} role=${req.user.role}`,
      );
    }

    return next.handle();
  }
}
