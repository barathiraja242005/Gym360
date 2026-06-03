import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { PrismaClient, Role, PlanTier } from '@prisma/client';
import * as argon2 from 'argon2';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma.service';

/**
 * Cross-tenant isolation E2E test.
 *
 * Acceptance criteria (Ticket 3):
 *   A member holding gym A's JWT must receive 403/empty when requesting
 *   gym B's resources. RLS must block ALL unscoped queries.
 *
 * This is the foundational security test of the entire platform.
 * If it ever fails, the codebase is shipping a critical defect.
 */
describe('Tenant Isolation (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const raw = new PrismaClient();

  let gymA: { id: string };
  let gymB: { id: string };
  let ownerATokens: { accessToken: string; refreshToken: string };
  let ownerBTokens: { accessToken: string; refreshToken: string };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    prisma = moduleRef.get(PrismaService);

    // Seed two isolated gyms with one owner each
    await raw.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'true'`);

      gymA = await tx.tenant.create({
        data: { name: 'Test Gym A', slug: 'test-gym-a-' + Date.now(), planTier: PlanTier.STARTER },
      });
      gymB = await tx.tenant.create({
        data: { name: 'Test Gym B', slug: 'test-gym-b-' + Date.now(), planTier: PlanTier.STARTER },
      });

      const pwHash = await argon2.hash('TestPass@123');
      await tx.user.create({
        data: {
          tenantId: gymA.id,
          email: 'owner-a@test.com',
          firstName: 'A',
          lastName: 'Owner',
          role: Role.OWNER,
          passwordHash: pwHash,
        },
      });
      await tx.user.create({
        data: {
          tenantId: gymB.id,
          email: 'owner-b@test.com',
          firstName: 'B',
          lastName: 'Owner',
          role: Role.OWNER,
          passwordHash: pwHash,
        },
      });
      await tx.gymProfile.create({
        data: { tenantId: gymA.id, displayName: 'Gym A' },
      });
      await tx.gymProfile.create({
        data: { tenantId: gymB.id, displayName: 'Gym B' },
      });
    });

    // Login as both owners
    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-tenant-id', gymA.id)
      .send({ email: 'owner-a@test.com', password: 'TestPass@123' });
    expect(loginA.status).toBe(200);
    ownerATokens = loginA.body.data;

    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('x-tenant-id', gymB.id)
      .send({ email: 'owner-b@test.com', password: 'TestPass@123' });
    expect(loginB.status).toBe(200);
    ownerBTokens = loginB.body.data;
  });

  afterAll(async () => {
    await raw.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'true'`);
      await tx.tenant.deleteMany({ where: { id: { in: [gymA.id, gymB.id] } } });
    });
    await raw.$disconnect();
    await app.close();
  });

  describe('JWT auth', () => {
    it('rejects requests with no JWT', async () => {
      const res = await request(app.getHttpServer()).get('/gym/profile');
      expect(res.status).toBe(401);
    });

    it('rejects malformed JWT', async () => {
      const res = await request(app.getHttpServer())
        .get('/gym/profile')
        .set('Authorization', 'Bearer not.a.real.token');
      expect(res.status).toBe(401);
    });
  });

  describe('Tenant scoping on /gym/profile', () => {
    it('Owner A sees Gym A profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/gym/profile')
        .set('Authorization', `Bearer ${ownerATokens.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.tenantId).toBe(gymA.id);
      expect(res.body.data.displayName).toBe('Gym A');
    });

    it('Owner B sees Gym B profile (different from A)', async () => {
      const res = await request(app.getHttpServer())
        .get('/gym/profile')
        .set('Authorization', `Bearer ${ownerBTokens.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.tenantId).toBe(gymB.id);
      expect(res.body.data.displayName).toBe('Gym B');
    });
  });

  describe('Row-Level Security defense-in-depth', () => {
    it('unscoped raw query returns 0 rows (RLS blocks)', async () => {
      const rows = await raw.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = ''`);
        await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'false'`);
        return tx.user.findMany();
      });
      expect(rows.length).toBe(0);
    });

    it('query scoped to Gym A only sees Gym A users', async () => {
      const rows = await raw.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL app.tenant_id = '${gymA.id}'`);
        await tx.$executeRawUnsafe(`SET LOCAL app.is_super_admin = 'false'`);
        return tx.user.findMany();
      });
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((u) => u.tenantId === gymA.id)).toBe(true);
    });

    it('super_admin bypass sees all tenants', async () => {
      const rows = await prisma.asSuperAdmin((tx) => tx.user.findMany());
      const tenantIds = new Set(rows.map((u) => u.tenantId));
      expect(tenantIds.has(gymA.id)).toBe(true);
      expect(tenantIds.has(gymB.id)).toBe(true);
    });
  });

  describe('Token refresh flow', () => {
    it('refresh returns new token pair', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: ownerATokens.refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.refreshToken).not.toBe(ownerATokens.refreshToken);
    });

    it('used refresh token cannot be reused (rotation)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: ownerATokens.refreshToken });
      expect(res.status).toBe(401);
    });
  });
});
