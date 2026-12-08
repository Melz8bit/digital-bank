import { useAuthStore } from '@/store/authStore';
import { logout } from '@/lib/logout';

// Dev: the API on localhost. Production web build: '/api' on the same origin (nginx proxies it).
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const data = await res.json().catch(() => null);

    // Expired or invalid token (sent only by requireAuth): drop the session so the user lands on Login
    // instead of being stuck on an error. Wrong-PIN / wrong-password 401s have no code and fall through.
    if (res.status === 401 && data?.code === 'SESSION_INVALID') {
      logout();
      throw new Error('Your session has expired. Please log in again.');
    }

    throw new Error(typeof data?.message === 'string' ? data.message : 'Something went wrong.');
  }

  // 204 No Content has no body to parse.
  if (res.status === 204) return undefined as T;
  return res.json();
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  { body, auth = true }: { body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) headers.Authorization = `Bearer ${useAuthStore.getState().token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the bank right now. Check your connection and try again.");
  }
  return handleResponse<T>(res);
}

export const postJson = <T>(path: string, body: unknown) =>
  request<T>('POST', path, { body, auth: false });
export const getJson = <T>(path: string) => request<T>('GET', path, { auth: false });
export const getJsonAuth = <T>(path: string) => request<T>('GET', path);
export const postJsonAuth = <T>(path: string, body?: unknown) => request<T>('POST', path, { body });
export const patchJsonAuth = <T>(path: string, body: unknown) =>
  request<T>('PATCH', path, { body });
export const deleteAuth = (path: string) => request<void>('DELETE', path);
