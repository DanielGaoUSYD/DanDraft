// Frontend client for the users module; mirrors backend UsersController.

import { apiRequest } from './client';
import type { UserRole } from './auth';

// Literal unions mirrored from backend enums.
export const USER_STATUSES = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const GENDERS = [
  'Male',
  'Female',
  'Non-binary',
  'Prefer not to say',
] as const;
export type Gender = (typeof GENDERS)[number];

export const DELIVERY_MODES = ['in-person', 'online', 'hybrid'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const MODE_OF_ATTENDANCE = ['full-time', 'part-time'] as const;
export type ModeOfAttendance = (typeof MODE_OF_ATTENDANCE)[number];

// ===== Response shapes (aligned with UsersService.toSafe output) =====

export type StudentProfile = {
  unikey?: string;
  class?: string;
  deliveryMode?: DeliveryMode;
  wam?: number;
  modeOfAttendance?: ModeOfAttendance;
  team?: string;
  matchmakingSurvey?: string;
  attendanceTaken?: number;
  attendanceCount?: number;
  tempCheckCount?: number;
  attendanceCountCopy?: number;
};

export type SponsorProfile = {
  sponsorNo?: number;
  phoneContact?: string;
  company?: string;
  programsSupported?: string;
  corporateLogo?: string;
  tranches?: string;
  projectBrief?: string;
  receivedVideo?: string;
  sponsorCategory?: string;
  messageToSponsor?: string;
  takenExitSurvey?: boolean;
  lastContact?: string;
  notes?: string;
};

export type InstructorProfile = {
  team?: string;
  breakoutRoom?: string;
};

export type Me = {
  _id: string;
  email: string;
  role: UserRole;
  // Full permission set. Always contains at least `role`. Populated for
  // every response since the cas-16 multi-role migration — legacy docs are
  // backfilled on backend boot.
  roles: UserRole[];
  name?: string;
  preferredName?: string;
  gender?: Gender;
  status?: UserStatus;
  studentProfile?: StudentProfile;
  sponsorProfile?: SponsorProfile;
  instructorProfile?: InstructorProfile;
  createdAt?: string;
  updatedAt?: string;
};

// ===== Request shapes =====

export type UpdateMeInput = {
  name?: string;
  preferredName?: string;
  gender?: Gender;
  // Backend only accepts the profile sub-doc matching the caller's role; any
  // other role's profile sent here is ignored.
  studentProfile?: Record<string, never>; // No self-editable student fields yet.
  sponsorProfile?: Partial<
    Pick<
      SponsorProfile,
      'phoneContact' | 'company' | 'corporateLogo' | 'projectBrief' | 'takenExitSurvey'
    >
  >;
  instructorProfile?: Record<string, never>;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

// ===== Self-service endpoints =====

export function getMe(): Promise<Me> {
  return apiRequest<Me>('/users/me');
}

export function updateMe(patch: UpdateMeInput): Promise<Me> {
  return apiRequest<Me>('/users/me', { method: 'PATCH', body: patch });
}

export async function changePassword(
  input: ChangePasswordInput,
): Promise<void> {
  await apiRequest<void>('/users/me/password', {
    method: 'POST',
    body: input,
  });
}

// ===== Admin endpoints =====

export type AdminListResponse = {
  items: Me[];
  page: number;
  pageSize: number;
  total: number;
  // Backend has returned totalPages since 2026-04-19 (aligned with the
  // Projects list). Kept optional so legacy deployments still type-check;
  // the UI falls back to total/pageSize when absent.
  totalPages?: number;
};

export type AdminListParams = {
  page?: number;
  pageSize?: number;
  role?: UserRole;
  search?: string;
};

export function adminGetUser(id: string): Promise<Me> {
  return apiRequest<Me>(`/users/${id}`);
}

export function adminListUsers(
  params: AdminListParams = {},
): Promise<AdminListResponse> {
  return apiRequest<AdminListResponse>('/users', { query: params });
}

export type AdminUpdateUserInput = {
  name?: string;
  preferredName?: string;
  gender?: Gender;
  status?: UserStatus;
  role?: UserRole;
  // Full roles list to persist. When omitted the backend leaves the list
  // untouched; when provided it replaces the stored value wholesale and
  // must include the (new or existing) primary role.
  roles?: UserRole[];
  studentProfile?: Partial<StudentProfile>;
  sponsorProfile?: Partial<SponsorProfile>;
  instructorProfile?: Partial<InstructorProfile>;
};

export function adminUpdateUser(
  id: string,
  patch: AdminUpdateUserInput,
): Promise<Me> {
  return apiRequest<Me>(`/users/${id}`, { method: 'PATCH', body: patch });
}

// Admin create-user: the backend generates a one-time temporary password and
// returns the plaintext in the response. The UI must display it exactly once
// (e.g. in a dialog success panel); **never** persist it to localStorage.
export type AdminCreateUserInput = {
  email: string;
  role: UserRole;
  // Optional additional roles granted at creation time. The backend will
  // merge `role` into this list if omitted, so passing a single-role array
  // is redundant but harmless.
  roles?: UserRole[];
  name?: string;
  preferredName?: string;
  gender?: Gender;
  status?: UserStatus;
  studentProfile?: Partial<StudentProfile>;
  sponsorProfile?: Partial<SponsorProfile>;
  instructorProfile?: Partial<InstructorProfile>;
};

export type AdminCreateUserResponse = {
  user: Me;
  temporaryPassword: string;
};

export function adminCreateUser(
  input: AdminCreateUserInput,
): Promise<AdminCreateUserResponse> {
  return apiRequest<AdminCreateUserResponse>('/users', {
    method: 'POST',
    body: input,
  });
}

// ===== Helpers =====

/** Falls back to the local part of the email so the UI never renders "undefined". */
export function displayNameOf(u: Pick<Me, 'name' | 'preferredName' | 'email'>): string {
  if (u.preferredName && u.preferredName.trim()) return u.preferredName;
  if (u.name && u.name.trim()) return u.name;
  if (u.email) return u.email.split('@')[0];
  return 'User';
}
