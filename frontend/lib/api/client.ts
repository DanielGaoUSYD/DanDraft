// Shared backend API client. Responsibilities:
//   1) Resolve NEXT_PUBLIC_API_BASE_URL (defaults to http://localhost:3000/api).
//   2) Inject the access_token from localStorage into the Authorization header.
//   3) Convert NestJS's standard error body ({ message, statusCode }) into a
//      structured ApiError the UI can render.

// localStorage key for the JWT. Login and logout both read/write this key.
export const TOKEN_STORAGE_KEY = 'cas.access_token';
export const ROLE_STORAGE_KEY = 'cas.role';
export const EMAIL_STORAGE_KEY = 'cas.email';
export const USER_ID_STORAGE_KEY = 'cas.user_id';

// Exported so non-JSON paths (e.g. multipart uploads that bypass the
// `apiRequest` helper) can reuse the same base URL without re-reading
// env vars.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api';

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  // Objects are JSON.stringify'd; strings are sent as-is.
  body?: unknown;
  // Explicit opt-out of auth for calls such as anonymous guest submissions.
  withAuth?: boolean;
  // Allows callers to override Accept / Content-Type / etc.
  headers?: Record<string, string>;
  // Query params serialised to `?a=1&b=2`; undefined / null entries are skipped.
  query?: Record<string, string | number | boolean | undefined | null>;
};

export class ApiError extends Error {
  readonly statusCode: number;
  readonly payload: unknown;
  constructor(message: string, statusCode: number, payload: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

function buildQueryString(query?: ApiRequestOptions['query']): string {
  if (!query) return '';
  const entries = Object.entries(query).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  );
  if (entries.length === 0) return '';
  const params = new URLSearchParams();
  for (const [k, v] of entries) {
    params.set(k, String(v));
  }
  return `?${params.toString()}`;
}

function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

/**
 * Generic request helper. `T` is the expected JSON response type.
 * On failure it throws ApiError (carrying statusCode and the raw payload)
 * so each page can decide how to surface the error.
 */
export async function apiRequest<T = unknown>(
  path: string,
  opts: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    withAuth = true,
    headers = {},
    query,
  } = opts;

  const url = `${API_BASE_URL}${path}${buildQueryString(query)}`;
  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  // Only set Content-Type when sending JSON, leaving room for FormData,
  // CSV downloads, or other future payload types.
  let finalBody: BodyInit | undefined;
  if (body !== undefined) {
    if (typeof body === 'string') {
      finalBody = body;
    } else {
      finalBody = JSON.stringify(body);
      finalHeaders['Content-Type'] =
        finalHeaders['Content-Type'] ?? 'application/json';
    }
  }

  if (withAuth) {
    const token = readToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers: finalHeaders,
    body: finalBody,
    // Backend already configures CORS; we don't send cookies because the
    // JWT travels via the Authorization header.
    credentials: 'omit',
  });

  // 204 No Content (etc.) returns undefined straight away.
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const parsed = text
    ? (() => {
        try {
          return JSON.parse(text);
        } catch {
          return text;
        }
      })()
    : null;

  if (!response.ok) {
    const raw = parsed as
      | { message?: string | string[]; error?: string }
      | string
      | null;
    let message: string;
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.message)) message = raw.message.join(', ');
      else message = raw.message ?? raw.error ?? `HTTP ${response.status}`;
    } else if (typeof raw === 'string' && raw.length > 0) {
      message = raw;
    } else {
      message = `HTTP ${response.status}`;
    }
    throw new ApiError(message, response.status, parsed);
  }

  return parsed as T;
}
