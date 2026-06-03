import { Role } from './roles';

export interface BaseEntity {
  id: string; // UUID v4
  createdAt: string; // ISO 8601 UTC
  updatedAt: string; // ISO 8601 UTC
}

export interface TenantScopedEntity extends BaseEntity {
  tenantId: string;
}

export interface Tenant extends BaseEntity {
  name: string;
  slug: string;
  isActive: boolean;
  planTier: 'starter' | 'growth' | 'pro' | 'enterprise';
}

export interface User extends TenantScopedEntity {
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
}

export interface Member extends TenantScopedEntity {
  userId: string;
  trainerId?: string;
  membershipStartDate: string;
  membershipEndDate?: string;
  isAtRisk: boolean;
  atRiskReasons?: string[];
  pointsBalance: number;
}

export interface WorkoutPlan extends TenantScopedEntity {
  trainerId: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface WorkoutLog extends TenantScopedEntity {
  memberId: string;
  workoutPlanId: string;
  loggedAt: string;
  exerciseLogs: ExerciseLog[];
}

export interface ExerciseLog {
  exerciseId: string;
  sets: number;
  reps: number;
  weightKg?: number;
  completedAt: string;
}

export interface NutritionPlan extends TenantScopedEntity {
  trainerId: string;
  memberId: string;
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
}

export interface ProgressEntry extends TenantScopedEntity {
  memberId: string;
  weightKg?: number;
  bodyFatPercent?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  loggedAt: string;
}

export interface Payment extends TenantScopedEntity {
  memberId: string;
  amountPaise: number; // paise (₹ × 100)
  status: 'pending' | 'success' | 'failed' | 'refunded';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  gstAmountPaise: number;
  invoiceId?: string;
  paidAt?: string;
}
