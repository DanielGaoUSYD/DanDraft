// Frontend client for POST /users/bulk-upload. Uses a FormData body so
// `apiRequest`'s JSON defaults don't apply; we call fetch directly to
// preserve the multipart content-type boundary the browser generates.

import { API_BASE_URL, ApiError, TOKEN_STORAGE_KEY } from './client';
import type { UserRole } from './auth';

export type BulkUploadCreatedRow = {
  row: number;
  email: string;
  role: UserRole;
  roles: UserRole[];
  temporaryPassword?: string;
};

export type BulkUploadSkippedRow = {
  row: number;
  email: string;
  reason: string;
  detail?: string;
};

export type BulkUploadErrorRow = {
  row: number;
  reason: string;
  detail?: string;
  raw?: Record<string, string>;
};

export type BulkUploadResult = {
  dryRun: boolean;
  summary: {
    total: number;
    created: number;
    skipped: number;
    errors: number;
  };
  created: BulkUploadCreatedRow[];
  skipped: BulkUploadSkippedRow[];
  errors: BulkUploadErrorRow[];
};

export async function bulkUploadUsers(
  file: File,
  options: { dryRun: boolean },
): Promise<BulkUploadResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('dryRun', options.dryRun ? 'true' : 'false');

  const token =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
      : null;

  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const resp = await fetch(`${API_BASE_URL}/users/bulk-upload`, {
    method: 'POST',
    headers,
    body: form,
  });

  // Align error surface with the JSON apiRequest helper so callers can
  // uniformly catch `ApiError` regardless of which path fired the
  // request.
  if (!resp.ok) {
    let detail: unknown;
    try {
      detail = await resp.json();
    } catch {
      detail = await resp.text().catch(() => '');
    }
    const message =
      typeof detail === 'object' &&
      detail !== null &&
      'message' in detail &&
      typeof (detail as { message?: unknown }).message === 'string'
        ? (detail as { message: string }).message
        : `Request failed with status ${resp.status}`;
    throw new ApiError(message, resp.status, detail);
  }

  return (await resp.json()) as BulkUploadResult;
}

/** CSV template shown to admins as the canonical column order. */
export const BULK_UPLOAD_CSV_TEMPLATE = [
  'email,role,roles,name,preferredName',
  'jane.doe@example.com,student,,Jane Doe,Jane',
  'acme.pm@example.com,sponsor,,Pat M.,',
  'pm-and-sponsor@example.com,sponsor,instructor,Alex Lee,',
].join('\n');
