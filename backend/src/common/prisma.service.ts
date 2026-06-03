import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

export interface TenantContext {
  tenantId: string | null;
  isSuperAdmin: boolean;
}

/**
 * PrismaService — wraps PrismaClient with tenant-aware transaction helpers.
 *
 * Connection pooling defeats `SET app.tenant_id` set outside a transaction
 * (next request may get a different connection). To make RLS reliable, every
 * tenant-scoped query MUST run inside `withTenant(ctx, ...)` which uses
 * SET LOCAL inside an interactive transaction.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Prisma connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Runs `fn` inside a transaction with the tenant context applied at the
   * Postgres session level — so RLS policies activate automatically.
   */
  async withTenant<T>(
    ctx: TenantContext,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(async (tx) => {
      if (ctx.isSuperAdmin) {
        await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'true'`);
      } else {
        await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'false'`);
      }

      if (ctx.tenantId) {
        // Quote the UUID — tenantId is validated UUID format upstream
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${ctx.tenantId}'`);
      } else {
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = ''`);
      }

      return fn(tx);
    });
  }

  /**
   * Convenience: run a single query with tenant context. For multi-query
   * operations, use withTenant() and pass the tx client through.
   */
  async asTenant<T>(
    tenantId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.withTenant({ tenantId, isSuperAdmin: false }, fn);
  }

  async asSuperAdmin<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.withTenant({ tenantId: null, isSuperAdmin: true }, fn);
  }
}
