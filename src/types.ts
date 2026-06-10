export type SessionStatus = 'creating' | 'ready' | 'active' | 'terminating' | 'error';
export type InstanceTier = 'pro' | 'ultra';
export type PlatformId = 'steam' | 'epic' | 'battlenet';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  subscription_plan: InstanceTier;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  created_at: Date;
}

export interface Session {
  id: string;
  user_id: string;
  game_id: string;
  platform_id: PlatformId;
  instance_id: string | null;
  instance_ip: string | null;
  started_at: Date;
  ended_at: Date | null;
  duration_minutes: number | null;
  status: SessionStatus;
}

export interface StartSessionRequest {
  gameId: string;
  steamId: string;
  platformId: PlatformId;
  tier: InstanceTier;
}

export interface CachedSession {
  userId: string;
  gameId: string;
  platformId: PlatformId;
  instanceId: string | null;
  instanceIp: string | null;
  status: SessionStatus;
  lastActivityAt: number;
  createdAt: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  subscriptionPlan: InstanceTier;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  userId: string;
  token: string;
}

export interface SubscriptionRequest {
  planTier: 'pro' | 'ultra';
}

export interface ChangePlanRequest {
  newPlanTier: 'pro' | 'ultra';
}

export interface SubscriptionResponse {
  subscriptionId: string;
  customerId: string;
  planTier: 'pro' | 'ultra';
}

export interface InvoiceResponse {
  id: string;
  amount_due: number;
  amount_paid: number;
  currency: string;
  status: string;
  created: number;
}

export interface UsageResponse {
  hoursRecorded: number;
  timestamp: number;
}
