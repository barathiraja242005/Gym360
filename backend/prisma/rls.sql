-- =====================================================================
-- GymSync AI — Row-Level Security policies
-- Defense-in-depth: even if a query forgets WHERE tenant_id = ...,
-- PostgreSQL refuses to return rows from other tenants.
--
-- Tenant identity is read from session var `app.tenant_id`, set per-request
-- by TenantContextMiddleware inside a transaction (SET LOCAL).
--
-- Apply via: psql $DATABASE_URL -f prisma/rls.sql
-- =====================================================================

-- Helper: returns the current tenant_id from session
CREATE OR REPLACE FUNCTION current_tenant_id() RETURNS uuid AS $$
BEGIN
  RETURN NULLIF(current_setting('app.tenant_id', true), '')::uuid;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Helper: returns true if current session is super_admin (bypasses RLS)
CREATE OR REPLACE FUNCTION is_super_admin() RETURNS boolean AS $$
BEGIN
  RETURN COALESCE(current_setting('app.is_super_admin', true)::boolean, false);
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================================
-- Enable RLS on every tenant-scoped table
-- =====================================================================

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'users', 'refresh_tokens', 'gym_profiles', 'members', 'trainers',
    'exercises', 'workout_plans', 'workout_plan_items', 'workout_assignments',
    'workout_logs', 'exercise_logs',
    'nutrition_plans', 'meal_items', 'meal_logs',
    'progress_entries', 'progress_photos',
    'habits', 'habit_logs', 'rewards', 'point_ledger',
    'subscriptions', 'payments', 'invoices',
    'notifications', 'audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

-- =====================================================================
-- Generic tenant-scoped policy
-- Allow access when row.tenant_id = current_tenant_id() OR caller is super_admin
-- =====================================================================

DO $$
DECLARE
  tbl text;
  policy_name text;
  tenant_tables text[] := ARRAY[
    'users', 'gym_profiles', 'members', 'trainers',
    'workout_plans', 'workout_assignments', 'workout_logs',
    'nutrition_plans', 'meal_logs',
    'progress_entries', 'progress_photos',
    'habits', 'habit_logs', 'rewards', 'point_ledger',
    'subscriptions', 'payments', 'invoices', 'notifications'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    policy_name := tbl || '_tenant_isolation';
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', policy_name, tbl);
    EXECUTE format(
      'CREATE POLICY %I ON %I
       USING (tenant_id = current_tenant_id() OR is_super_admin())
       WITH CHECK (tenant_id = current_tenant_id() OR is_super_admin())',
      policy_name, tbl
    );
  END LOOP;
END $$;

-- Tables that reach tenant via a join (no direct tenant_id):

-- refresh_tokens → user.tenant_id
DROP POLICY IF EXISTS refresh_tokens_tenant_isolation ON refresh_tokens;
CREATE POLICY refresh_tokens_tenant_isolation ON refresh_tokens
  USING (
    is_super_admin() OR
    user_id IN (SELECT id FROM users WHERE tenant_id = current_tenant_id())
  );

-- exercise_logs → workout_log.tenant_id
DROP POLICY IF EXISTS exercise_logs_tenant_isolation ON exercise_logs;
CREATE POLICY exercise_logs_tenant_isolation ON exercise_logs
  USING (
    is_super_admin() OR
    workout_log_id IN (SELECT id FROM workout_logs WHERE tenant_id = current_tenant_id())
  );

-- workout_plan_items → workout_plan.tenant_id
DROP POLICY IF EXISTS workout_plan_items_tenant_isolation ON workout_plan_items;
CREATE POLICY workout_plan_items_tenant_isolation ON workout_plan_items
  USING (
    is_super_admin() OR
    workout_plan_id IN (SELECT id FROM workout_plans WHERE tenant_id = current_tenant_id())
  );

-- meal_items → nutrition_plan.tenant_id
DROP POLICY IF EXISTS meal_items_tenant_isolation ON meal_items;
CREATE POLICY meal_items_tenant_isolation ON meal_items
  USING (
    is_super_admin() OR
    nutrition_plan_id IN (SELECT id FROM nutrition_plans WHERE tenant_id = current_tenant_id())
  );

-- Exercises: tenant_id is nullable (null = global default visible to all)
DROP POLICY IF EXISTS exercises_tenant_isolation ON exercises;
CREATE POLICY exercises_tenant_isolation ON exercises
  USING (
    tenant_id IS NULL OR
    tenant_id = current_tenant_id() OR
    is_super_admin()
  )
  WITH CHECK (
    tenant_id = current_tenant_id() OR is_super_admin()
  );

-- audit_logs: super_admin can read all; tenants read their own
DROP POLICY IF EXISTS audit_logs_tenant_isolation ON audit_logs;
CREATE POLICY audit_logs_tenant_isolation ON audit_logs
  USING (
    is_super_admin() OR
    tenant_id = current_tenant_id()
  );

-- =====================================================================
-- Sanity check function (used by tests)
-- =====================================================================
CREATE OR REPLACE FUNCTION test_rls_blocks_unscoped_access() RETURNS boolean AS $$
DECLARE
  user_count int;
BEGIN
  -- Without tenant context, must return 0 rows
  PERFORM set_config('app.tenant_id', '', true);
  PERFORM set_config('app.is_super_admin', 'false', true);
  SELECT COUNT(*) INTO user_count FROM users;
  RETURN user_count = 0;
END;
$$ LANGUAGE plpgsql;
