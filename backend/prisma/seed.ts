import { PrismaClient, Role, PlanTier } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding database...');

  // Super admin
  const superAdminHash = await argon2.hash('SuperAdmin@123');
  await prisma.superAdmin.upsert({
    where: { email: 'admin@gymsync.ai' },
    update: {},
    create: { email: 'admin@gymsync.ai', passwordHash: superAdminHash },
  });

  // Demo gym 1
  const gym1 = await prisma.tenant.upsert({
    where: { slug: 'iron-temple-delhi' },
    update: {},
    create: { name: 'Iron Temple Gym', slug: 'iron-temple-delhi', planTier: PlanTier.GROWTH },
  });

  const ownerHash = await argon2.hash('Owner@123456');
  const owner1 = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gym1.id, email: 'owner@irontemple.com' } },
    update: {},
    create: {
      tenantId: gym1.id,
      email: 'owner@irontemple.com',
      firstName: 'Rajesh',
      lastName: 'Kumar',
      role: Role.OWNER,
      passwordHash: ownerHash,
    },
  });

  await prisma.gymProfile.upsert({
    where: { tenantId: gym1.id },
    update: {},
    create: {
      tenantId: gym1.id,
      displayName: 'Iron Temple Gym',
      city: 'Delhi',
      state: 'Delhi',
    },
  });

  const trainerHash = await argon2.hash('Trainer@123');
  const trainerUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gym1.id, email: 'trainer@irontemple.com' } },
    update: {},
    create: {
      tenantId: gym1.id,
      email: 'trainer@irontemple.com',
      firstName: 'Priya',
      lastName: 'Sharma',
      role: Role.TRAINER,
      passwordHash: trainerHash,
    },
  });

  await prisma.trainer.upsert({
    where: { userId: trainerUser.id },
    update: {},
    create: { tenantId: gym1.id, userId: trainerUser.id },
  });

  const memberHash = await argon2.hash('Member@123');
  const memberUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gym1.id, email: 'member@irontemple.com' } },
    update: {},
    create: {
      tenantId: gym1.id,
      email: 'member@irontemple.com',
      firstName: 'Arjun',
      lastName: 'Singh',
      role: Role.MEMBER,
      passwordHash: memberHash,
    },
  });

  await prisma.member.upsert({
    where: { userId: memberUser.id },
    update: {},
    create: {
      tenantId: gym1.id,
      userId: memberUser.id,
      membershipStartDate: new Date('2026-01-01'),
      membershipEndDate: new Date('2026-12-31'),
    },
  });

  // Demo gym 2 (isolated)
  const gym2 = await prisma.tenant.upsert({
    where: { slug: 'fit-zone-mumbai' },
    update: {},
    create: { name: 'FitZone Mumbai', slug: 'fit-zone-mumbai', planTier: PlanTier.STARTER },
  });

  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gym2.id, email: 'owner@fitzone.com' } },
    update: {},
    create: {
      tenantId: gym2.id,
      email: 'owner@fitzone.com',
      firstName: 'Aditya',
      lastName: 'Mehta',
      role: Role.OWNER,
      passwordHash: ownerHash,
    },
  });

  await prisma.gymProfile.upsert({
    where: { tenantId: gym2.id },
    update: {},
    create: {
      tenantId: gym2.id,
      displayName: 'FitZone Mumbai',
      city: 'Mumbai',
      state: 'Maharashtra',
    },
  });

  console.log('Seed complete.');
  console.log('Super admin: admin@gymsync.ai / SuperAdmin@123');
  console.log('Gym 1 owner: owner@irontemple.com / Owner@123456 (x-tenant-id: ' + gym1.id + ')');
  console.log('Gym 1 trainer: trainer@irontemple.com / Trainer@123');
  console.log('Gym 1 member: member@irontemple.com / Member@123');
  console.log('Gym 2 owner: owner@fitzone.com / Owner@123456 (x-tenant-id: ' + gym2.id + ')');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
