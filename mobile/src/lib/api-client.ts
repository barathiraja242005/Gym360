import * as SecureStore from 'expo-secure-store';
import { ApiSuccess, ApiError, isApiError } from '@gymsync/shared';

const BASE_URL = process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3001';

const KEYS = { access: 'gs_access', refresh: 'gs_refresh', tenant: 'gs_tenant' } as const;

export async function getStoredTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  tenantId: string | null;
}> {
  const [accessToken, refreshToken, tenantId] = await Promise.all([
    SecureStore.getItemAsync(KEYS.access),
    SecureStore.getItemAsync(KEYS.refresh),
    SecureStore.getItemAsync(KEYS.tenant),
  ]);
  return { accessToken, refreshToken, tenantId };
}

export async function storeTokens(
  accessToken: string,
  refreshToken: string,
  tenantId: string,
): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(KEYS.access, accessToken),
    SecureStore.setItemAsync(KEYS.refresh, refreshToken),
    SecureStore.setItemAsync(KEYS.tenant, tenantId),
  ]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(KEYS.access),
    SecureStore.deleteItemAsync(KEYS.refresh),
    SecureStore.deleteItemAsync(KEYS.tenant),
  ]);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { accessToken, tenantId } = await getStoredTokens();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
  if (tenantId) headers['x-tenant-id'] = tenantId;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const body = (await res.json()) as ApiSuccess<T> | ApiError;

  if (isApiError(body)) {
    throw new Error(`${body.error.code}: ${body.error.message}`);
  }

  return body.data;
}

export async function login(
  email: string,
  password: string,
  tenantId: string,
): Promise<void> {
  const data = await apiRequest<{ accessToken: string; refreshToken: string }>('/auth/login', {
    method: 'POST',
    headers: { 'x-tenant-id': tenantId },
    body: JSON.stringify({ email, password }),
  });
  await storeTokens(data.accessToken, data.refreshToken, tenantId);
}
