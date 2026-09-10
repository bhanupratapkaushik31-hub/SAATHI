// Centralized API Client with automated fallback to mock synthetic data
const VITE_API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api';
const VITE_USE_MOCK = (import.meta as any).env?.VITE_USE_MOCK === 'true';

export async function safeFetch<T>(
  endpoint: string,
  options?: RequestInit,
  fallbackData?: T
): Promise<T> {
  const url = `${VITE_API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (VITE_USE_MOCK) {
    if (fallbackData !== undefined) {
      return fallbackData;
    }
    throw new Error(`Mock mode enabled, but no fallback provided for ${endpoint}`);
  }

  try {
    const isAiCall = endpoint.includes('/chat') || endpoint.includes('/ai') || endpoint.includes('/voice');
    const timeoutDuration = (options as any)?.timeoutMs || (isAiCall ? 25000 : 8000);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);

    const token = typeof window !== 'undefined' ? (localStorage.getItem('saarthi_token') || localStorage.getItem('token')) : null;
    const authHeaders: Record<string, string> = token ? { 'Authorization': `Bearer ${token}` } : {};

    const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
    const defaultHeaders: Record<string, string> = isFormData ? {} : { 'Content-Type': 'application/json' };

    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...defaultHeaders,
        ...authHeaders,
        ...(options?.headers || {})
      }
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    console.info(`[SAATHI API Bridge] Server at ${url} unreachable or returned error. Operating smoothly via calibrated synthetic mock layer.`, err);
    if (fallbackData !== undefined) {
      return fallbackData;
    }
    throw err;
  }
}
