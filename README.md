# GymSync AI

Multi-tenant SaaS platform for gyms in India — workout planning, nutrition,
progress tracking, AI insights, and the retention engine that flags at-risk
members before they churn.

## Apps

| App | Path | Tech |
|-----|------|------|
| Backend API | `/backend` | NestJS · Prisma · PostgreSQL · Redis · BullMQ |
| Owner & Trainer Web | `/web` | Next.js 14 · React · Tailwind |
| Member Mobile | `/mobile` | Expo · React Native · SecureStore |
| Shared types | `/packages/shared` | TypeScript |

## Quick start

See [docs/SETUP.md](./docs/SETUP.md) for full setup (Supabase + Upstash + secrets).

```bash
pnpm install
cp backend/.env.example backend/.env   # fill in DATABASE_URL, JWT secrets
pnpm --filter @gymsync/backend db:setup  # migrate + RLS + seed
pnpm dev
```

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  Clients                                                     │
│  [Owner Web] [Trainer Web] [Member Mobile] [Super Admin]    │
└────────────────────┬─────────────────────────────────────────┘
                     │ JWT (sub, tenant_id, role)
┌────────────────────▼─────────────────────────────────────────┐
│  NestJS API                                                  │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────────┐    │
│  │ Throttle │→│ JwtGuard │→│ RolesGuard              │    │
│  │ Guard    │  │ (global) │  │ + TenantInterceptor     │    │
│  └──────────┘  └──────────┘  └─────────────────────────┘    │
│                                          │                   │
│                       sets app.tenant_id on every txn        │
└──────────────────────────────────────────┼──────────────────┘
                                           ▼
┌──────────────────────────────────────────────────────────────┐
│  PostgreSQL (Supabase)                                       │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ RLS policies: tenant_id = current_tenant_id()         │  │
│  │ ↳ even unscoped queries return 0 rows                 │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## Multi-tenancy contract (non-negotiable)

1. **Every domain table** has `tenant_id` (NOT NULL, indexed, FK to tenants)
2. **Every query** runs inside `prisma.asTenant(tenantId, tx => ...)` or
   `prisma.asSuperAdmin(...)` — never the raw client
3. **RLS policies** are defense-in-depth: if app code forgets to scope,
   PostgreSQL still refuses to leak rows
4. **Super admin** is the only role that crosses tenants — and only via the
   isolated `/admin` app
5. **Test suite** (`test/tenant-isolation.e2e-spec.ts`) proves the boundary
   holds. CI fails if it ever breaks.

## Build modules (current status)

| Module | Status | Tickets |
|--------|--------|---------|
| **M1** Tenant isolation foundation | ✅ Done | T2, T3 |
| **M2** Gym + user management | ⏳ Next | T4, T5 |
| **M3** Workout module | 🔲 Planned | T6 |
| **M4** Nutrition + progress | 🔲 Planned | T7, T8 |
| **M5** Churn engine + AI | 🔲 Planned | T9, T10 |
| **M6** Web dashboards | 🔲 Planned | T11–T13 |
| **M7** Mobile member app | 🔲 Planned | T15–T17 |
| **M8** Razorpay payments | 🔲 Planned | T18 |
| **M9** Notifications + jobs | 🔲 Planned | T19, T20 |
| **M10** Super admin + hardening + CI/CD | 🔲 Planned | T14, T21–T23 |
