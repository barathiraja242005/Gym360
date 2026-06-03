import { Injectable, Scope, BadRequestException } from '@nestjs/common';
import { TenantContext } from '../prisma.service';

/**
 * Request-scoped holder for tenant context. Populated by JwtStrategy.validate()
 * via TenantContextInterceptor. Repositories read from this to scope queries.
 */
@Injectable({ scope: Scope.REQUEST })
export class TenantContextService {
  private ctx: TenantContext = { tenantId: null, isSuperAdmin: false };

  set(ctx: TenantContext): void {
    this.ctx = ctx;
  }

  get(): TenantContext {
    return this.ctx;
  }

  /** Required tenant getter — throws if missing (use on non-admin routes). */
  requireTenantId(): string {
    if (!this.ctx.tenantId) {
      throw new BadRequestException('Tenant context required for this operation');
    }
    return this.ctx.tenantId;
  }
}
