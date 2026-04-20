// Response shapes for POST /users/bulk-upload.
//
// The request body is multipart/form-data with a `file` field (CSV) and
// an optional `dryRun` field ("true" / "false"); it is not represented
// as a DTO class because multer provides the parsed file directly.

import { UserRole } from '../../roles/user-role.enum';

export interface BulkUploadCreatedRow {
  // 1-based row index in the original CSV, header row excluded. Makes
  // "fix row 7" instructions in the UI map 1:1 with the spreadsheet.
  row: number;
  email: string;
  role: UserRole;
  roles: UserRole[];
  // Only populated on non-dry-run runs. Callers must display it exactly
  // once (same contract as the single-user admin create endpoint).
  temporaryPassword?: string;
}

export interface BulkUploadSkippedRow {
  row: number;
  email: string;
  // Short machine-friendly code, e.g. 'email_in_use'.
  reason: string;
  detail?: string;
}

export interface BulkUploadErrorRow {
  row: number;
  reason: string;
  detail?: string;
  // Echo back the raw parsed row so the admin can diff against their
  // spreadsheet without flipping between windows.
  raw?: Record<string, string>;
}

export interface BulkUploadResult {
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
}
