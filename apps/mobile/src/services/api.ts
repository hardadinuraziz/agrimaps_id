import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { getSecureToken, setSecureToken, getOrgId } from './syncEngine';
import type { Field } from '../types/navigation';

declare const process: { env: Record<string, string | undefined> } | undefined;

const API_BASE = (typeof process !== 'undefined' && process?.env?.API_BASE_URL) || 'http://10.0.2.2:3000';
const ORG_KEY = '@agrimap/org_id';

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

/**
 * Checks if the device currently has network connectivity.
 */
export async function isOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return state.isConnected === true;
}

/**
 * Waits for the device to come back online, with a timeout.
 */
export async function waitForOnline(timeoutMs = 30000): Promise<boolean> {
  return new Promise((resolve) => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected === true) {
        unsubscribe();
        resolve(true);
      }
    });
    setTimeout(() => {
      unsubscribe();
      resolve(false);
    }, timeoutMs);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class ApiClient {
  private token: string | null = null;

  async loadToken(): Promise<string | null> {
    if (this.token) return this.token;
    this.token = await getSecureToken();
    return this.token;
  }

  async setToken(token: string): Promise<void> {
    this.token = token;
    await setSecureToken(token);
  }

  async clearToken(): Promise<void> {
    this.token = null;
    const { deleteSecureToken } = await import('./syncEngine');
    await deleteSecureToken();
    await AsyncStorage.removeItem(ORG_KEY);
  }

  async getOrgId(): Promise<string | null> {
    return getOrgId();
  }

  async setOrgId(orgId: string): Promise<void> {
    await AsyncStorage.setItem(ORG_KEY, orgId);
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    retriesLeft = MAX_RETRIES,
  ): Promise<T> {
    const token = await this.loadToken();
    const orgId = await this.getOrgId();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (orgId) headers['X-Organization-Id'] = orgId;

    const online = await isOnline();
    if (!online && options.method !== 'GET') {
      // Queue write operations for offline replay
      const { enqueueOperation } = await import('./syncEngine');
      const opId = await enqueueOperation(
        options.method as 'POST' | 'PUT' | 'DELETE' | 'PATCH',
        path,
        options.body ? JSON.parse(options.body as string) : undefined,
      );
      throw new ApiError(
        0,
        'Offline: operation queued for later sync',
        { queuedOperationId: opId },
      );
    }

    let lastError: unknown = null;
    for (let attempt = 0; attempt <= retriesLeft; attempt++) {
      try {
        const response = await fetch(`${API_BASE}${path}`, {
          ...options,
          headers,
        });

        if (response.status === 401 || response.status === 403) {
          let body: unknown;
          try {
            body = await response.json();
          } catch {
            body = await response.text();
          }
          throw new ApiError(response.status, response.statusText, body);
        }

        if (response.status === 409) {
          let body: unknown;
          try {
            body = await response.json();
          } catch {
            body = await response.text();
          }
          throw new ApiError(response.status, 'Conflict: server record differs', body);
        }

        if (!response.ok) {
          if (attempt < retriesLeft && (response.status === 429 || response.status >= 500)) {
            await sleep(RETRY_DELAY_MS * (attempt + 1));
            continue;
          }
          let body: unknown;
          try {
            body = await response.json();
          } catch {
            body = await response.text();
          }
          throw new ApiError(response.status, response.statusText, body);
        }

        if (response.status === 204) return undefined as T;
        return response.json() as Promise<T>;
      } catch (err) {
        lastError = err;
        if (err instanceof ApiError && err.status === 0) {
          // Offline queue error — don't retry
          throw err;
        }
        if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 409)) {
          throw err;
        }
        if (attempt < retriesLeft) {
          await sleep(RETRY_DELAY_MS * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }

  get<T>(path: string) {
    return this.request<T>(path, { method: 'GET' });
  }
  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  put<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  delete<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' });
  }

  // Field methods
  async listFields(organizationId?: string) {
    const orgId = organizationId ?? await this.getOrgId();
    if (!orgId) throw new Error('Organization ID not available');
    return this.request<Field[]>(`/agriculture/fields?organizationId=${orgId}`);
  }

  async getField(fieldId: string, organizationId?: string) {
    const orgId = organizationId ?? await this.getOrgId();
    if (!orgId) throw new Error('Organization ID not available');
    return this.request<Field>(`/agriculture/fields/${fieldId}?organizationId=${orgId}`);
  }

  // Farm methods
  async listFarms(organizationId?: string) {
    const orgId = organizationId ?? await this.getOrgId();
    if (!orgId) throw new Error('Organization ID not available');
    return this.request<any[]>(`/agriculture/farms?organizationId=${orgId}`);
  }

  async getFarm(farmId: string, organizationId?: string) {
    const orgId = organizationId ?? await this.getOrgId();
    if (!orgId) throw new Error('Organization ID not available');
    return this.request<any>(`/agriculture/farms/${farmId}?organizationId=${orgId}`);
  }
}

export const apiClient = new ApiClient();
export default apiClient;
export { API_BASE };