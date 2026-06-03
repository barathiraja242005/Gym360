import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { TenantContextService } from '../common/tenant/tenant-context';

@Injectable()
export class GymService {
  constructor(
    private prisma: PrismaService,
    private tenantCtx: TenantContextService,
  ) {}

  async getProfile(): Promise<unknown> {
    const tenantId = this.tenantCtx.requireTenantId();

    const profile = await this.prisma.asTenant(tenantId, (tx) =>
      tx.gymProfile.findUnique({ where: { tenantId } }),
    );

    if (!profile) throw new NotFoundException('Gym profile not found');
    return profile;
  }
}
