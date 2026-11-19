// mobile/src/lib/api.ts
import { supabase } from './supabase';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://metrix-ruddy.vercel.app';

let manualAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  manualAccessToken = token;
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export async function getAuthToken(): Promise<string | null> {
  if (manualAccessToken) {
    return manualAccessToken;
  }
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  } catch (err) {
    console.warn('Error fetching Supabase session token:', err);
    return null;
  }
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchApi<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = apiUrl(endpoint);
  const authHeaders = await getAuthHeaders();
  const mergedHeaders = {
    ...authHeaders,
    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(url, {
    ...options,
    headers: mergedHeaders,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let parsedError: string;
    try {
      const json = JSON.parse(errorBody);
      parsedError = json.error || json.message || errorBody;
    } catch {
      parsedError = errorBody || `HTTP error ${response.status}`;
    }
    throw new Error(parsedError);
  }

  return response.json() as Promise<T>;
}

export default {
  API_BASE_URL,
  apiUrl,
  setAccessToken,
  getAuthToken,
  getAuthHeaders,
  fetchApi,
};
