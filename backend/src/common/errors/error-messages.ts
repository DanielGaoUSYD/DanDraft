// Centralised error messages so we do not sprinkle string literals across the codebase.
// Each constant should be referenced from the place that throws the corresponding HttpException.

export const AUTH_ERRORS = {
  MISSING_BEARER_TOKEN: 'Missing bearer token',
  INVALID_TOKEN: 'Invalid token',
  TOKEN_EXPIRED: 'Token expired',
  AUTH_REQUIRED: 'Authentication required',
  ROLE_NOT_ALLOWED: (role: string): string =>
    `Role ${role} is not allowed for this resource`,
  ADMIN_ONLY: 'Admin only',
} as const;

export const PROJECT_ERRORS = {
  INVALID_ID: 'Invalid project id',
  NOT_FOUND: 'Project not found',
  EDIT_NOT_ALLOWED: 'Not allowed to edit this project',
  INSTRUCTOR_NOTES_RESTRICTED:
    'Only instructor or admin can edit instructorNotes',
  ILLEGAL_TRANSITION: (from: string, to: string): string =>
    `Illegal status transition: ${from} -> ${to}`,
  GUEST_REVIEW_REQUIRED: (current: string): string =>
    `Project is not in pending_guest_review (current: ${current})`,
  SPONSOR_CONFIRMATION_REQUIRED: (current: string): string =>
    `Project is not in pending_sponsor_confirmation (current: ${current})`,
  INVALID_CREATED_BY_ID: 'Invalid createdById',
  INVALID_SPONSOR_ID: 'Invalid sponsorId',
  ALREADY_DELETED: 'Project is already deleted',
  NOT_DELETED: 'Project is not currently deleted',
  EXPORT_FORMAT_NOT_SUPPORTED: (format: string): string =>
    `Export format not supported: ${format}`,
  SPONSOR_OWNER_REQUIRED: 'Only the assigned sponsor may perform this action',
  LIFECYCLE_REQUEST_WRONG_STATE: (current: string): string =>
    `Cannot submit lifecycle request in status ${current}`,
  LIFECYCLE_REQUEST_ALREADY_PENDING:
    'A lifecycle request is already pending for this project',
  LIFECYCLE_REQUEST_NOT_FOUND: 'Lifecycle request not found',
  LIFECYCLE_REQUEST_NOT_PENDING: 'Lifecycle request is not pending',
  SUBMIT_REQUIRES_DRAFT: (current: string): string =>
    `Only draft proposals can be submitted for review (current: ${current})`,
} as const;

export const USER_ERRORS = {
  INVALID_ID: 'Invalid user id',
  NOT_FOUND: 'User not found',
  EMAIL_IN_USE: 'Email already in use',
  CURRENT_PASSWORD_WRONG: 'Current password is incorrect',
  PASSWORD_TOO_SHORT: 'Password must be at least 8 characters',
  SELF_ROLE_CHANGE_FORBIDDEN: 'Cannot change your own role',
  SELF_STATUS_CHANGE_FORBIDDEN: 'Cannot change your own status',
} as const;

export const VOTE_ERRORS = {
  INVALID_RANK: 'Vote rank must be 1, 2 or 3',
  STUDENT_ONLY: 'Only students can cast preference votes',
  PROJECT_NOT_VOTABLE:
    'This project cannot be voted on in its current lifecycle status',
} as const;
