# GymSync AI — One-Time Setup Guide

## 1. Install pnpm (one-time)

pnpm was installed at `~/Library/pnpm`. Add to your shell profile:

```bash
echo 'export PNPM_HOME="$HOME/Library/pnpm"' >> ~/.zshrc
echo 'export PATH="$PNPM_HOME/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

## 2. Supabase (free tier — hosted Postgres)

1. Go to **https://supabase.com** → Sign in with GitHub
2. Click **New project**
   - Name: `gymsync-dev`
   - Database password: generate a strong one and save it
   - Region: **South Asia (Mumbai)** — `ap-south-1`
   - Plan: Free
3. Wait ~2 minutes for provisioning
4. Go to **Project Settings → Database → Connection string**
5. Copy the **URI** (looks like `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres`)
6. Paste into `backend/.env` as `DATABASE_URL=...`

## 3. Redis (free tier — Upstash)

For BullMQ job queues (used by churn engine + notifications):

1. Go to **https://upstash.com** → Sign in
2. **Create database** → Name: `gymsync-redis` → Region: Mumbai → Free tier
3. Copy the **Redis URL** (starts with `rediss://...`)
4. Paste into `backend/.env` as `REDIS_URL=...`

## 4. Generate JWT secrets

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
# run twice, paste outputs into JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
```

## 5. Install dependencies

```bash
cd /Users/barathiraja/Desktop/Projects/GymSync-AI
pnpm install
```

## 6. Run migrations + seed

```bash
cd backend
pnpm db:migrate:dev   # creates tables
pnpm db:rls           # enables row-level security
pnpm db:seed          # creates 2 demo gyms
```

## 7. Start dev servers

```bash
cd ..
pnpm dev
```

- Backend: http://localhost:3001
- Swagger docs: http://localhost:3001/api/docs
- Web: http://localhost:3000
- Mobile: scan QR with Expo Go app

## Demo credentials (after seed)

| Role | Email | Password | Tenant header |
|------|-------|----------|---------------|
| Super admin | admin@gymsync.ai | SuperAdmin@123 | (none) |
| Owner (Gym 1) | owner@irontemple.com | Owner@123456 | gym 1 UUID (from seed log) |
| Trainer (Gym 1) | trainer@irontemple.com | Trainer@123 | gym 1 UUID |
| Member (Gym 1) | member@irontemple.com | Member@123 | gym 1 UUID |
| Owner (Gym 2) | owner@fitzone.com | Owner@123456 | gym 2 UUID |
