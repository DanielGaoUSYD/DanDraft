// Frontend login / logout / session helpers. The JWT issued by the backend
// lives in localStorage only; no extra state library is required — pages
// subscribe via useEffect + the `storage` event or keep local state.

import {
  EMAIL_STORAGE_KEY,
  ROLE_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  USER_ID_STORAGE_KEY,
  apiRequest,
} from './client';

// Mirrors the backend UserRole enum.
export type UserRole = 'admin' | 'student' | 'sponsor' | 'instructor';

export type LoginResponse = {
  access_token: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
    // Full permission set. Always contains at least `role`; a user may also
    // hold additional roles (see cas-16 multi-role support on the backend).
    roles: UserRole[];
    name?: string | null;
    preferredName?: string | null;
  };
};

// localStorage key for the display name; null for unauthenticated sessions
// or legacy accounts that never set one.
export const NAME_STORAGE_KEY = 'cas.name';

// localStorage key for the full `roles` array, JSON-encoded. Kept separate
// from the single-value `ROLE_STORAGE_KEY` so consumers that only care
// about the primary role (landing page, sidebar shell) don't need to parse
// JSON, while the navigation layer can still branch on the full set.
export const ROLES_STORAGE_KEY = 'cas.roles';

/** Calls POST /api/auth/login and persists token / role / email on success. */
export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const data = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    withAuth: false,
    body: { email, password },
  });
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    window.localStorage.setItem(ROLE_STORAGE_KEY, data.user.role);
    window.localStorage.setItem(EMAIL_STORAGE_KEY, data.user.email);
    window.localStorage.setItem(USER_ID_STORAGE_KEY, data.user.id);
    // Persist the full roles list as JSON so the navigation layer can offer
    // role-specific entry points even before the user reloads.
    const rolesList =
      Array.isArray(data.user.roles) && data.user.roles.length > 0
        ? data.user.roles
        : [data.user.role];
    window.localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(rolesList));
    // Display name precedence at login: preferredName > name > empty.
    // When empty we remove the key so stale values from a previous login
    // don't linger.
    const displayName = data.user.preferredName || data.user.name || '';
    if (displayName) {
      window.localStorage.setItem(NAME_STORAGE_KEY, displayName);
    } else {
      window.localStorage.removeItem(NAME_STORAGE_KEY);
    }
  }
  return data;
}

/** Clear the local session. The caller decides where to navigate (usually /login). */
export function logout(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(ROLE_STORAGE_KEY);
  window.localStorage.removeItem(ROLES_STORAGE_KEY);
  window.localStorage.removeItem(EMAIL_STORAGE_KEY);
  window.localStorage.removeItem(USER_ID_STORAGE_KEY);
  window.localStorage.removeItem(NAME_STORAGE_KEY);
}

export function getStoredName(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(NAME_STORAGE_KEY);
}

export function getStoredUserId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(USER_ID_STORAGE_KEY);
}

export function getStoredRole(): UserRole | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
}

/**
 * Return the full persisted roles list (primary role first). Falls back to
 * `[role]` if only the legacy ROLE_STORAGE_KEY is present, so sessions that
 * predate the multi-role migration keep working.
 */
export function getStoredRoles(): UserRole[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(ROLES_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (r): r is UserRole =>
            r === 'admin' || r === 'student' || r === 'sponsor' || r === 'instructor',
        );
      }
    } catch {
      // fall through to single-role fallback
    }
  }
  const single = window.localStorage.getItem(ROLE_STORAGE_KEY);
  return single ? [single as UserRole] : [];
}

export function getStoredEmail(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(EMAIL_STORAGE_KEY);
}

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));
}

/** Post-login landing route per role (admin -> /admin, sponsor -> /sponsor, ...). */
export function landingPathForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'sponsor':
      return '/sponsor';
    case 'student':
      return '/student';
    case 'instructor':
      return '/instructor';
    default:
      return '/';
  }
}
