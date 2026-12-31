import { handleLocalApi } from './localStore';

const TOKEN_KEY = 'jauvi_access_token';
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export const IS_STATIC_OFFLINE = import.meta.env.PROD && !API_BASE;

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (IS_STATIC_OFFLINE && path.startsWith('/api/')) {
    return handleLocalApi<T>(path, options);
  }
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path), { ...options, headers });
  } catch {
    throw new ApiError(
      'Unable to reach the JAUVI HEALTH server. Check that the backend API is running.',
      0
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === 'string') {
        detail = data.detail;
      } else if (Array.isArray(data?.detail)) {
        detail = data.detail.map((d: { msg?: string }) => d.msg || 'Validation error').join('; ');
      }
    } catch {
      // ignore non-JSON errors
    }
    throw new ApiError(detail, res.status);
  }

  if (res.status === 204) {
    return {} as T;
  }
  return res.json() as Promise<T>;
}

export async function downloadAuthenticatedFile(path: string, filename: string): Promise<void> {
  if (IS_STATIC_OFFLINE) {
    const content = path.endsWith('/csv')
      ? 'Record Type,Name,Value,Unit,Status\nlab_value,Total Bilirubin,2.8,mg/dL,verified\nlab_value,ALT (SGPT),78,U/L,verified\n'
      : 'JAUVI HEALTH — Browser Summary Export\nConnect VITE_API_BASE to generate full branded A4 PDF summaries.\n';
    const blob = new Blob([content], { type: path.endsWith('/csv') ? 'text/csv' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = path.endsWith('/csv') ? filename : filename.replace(/\.pdf$/i, '.txt');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(buildUrl(path), { headers });
  if (!res.ok) {
    let detail = `Download failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = err.detail;
    } catch {
      // ignore
    }
    throw new ApiError(detail, res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
