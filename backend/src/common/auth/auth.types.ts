// Shared authentication types: the JWT payload shape and the request user
// the JwtAuthGuard attaches to req.user.

import { UserRole } from '../../roles/user-role.enum';

// Payload signed by `AuthService.login`. Since cas-16 users may hold more
// than one role, `roles` carries the full permission set while `role` keeps
// the legacy "primary role" (drives the landing page and UI shell). Old
// tokens issued before the multi-role migration lack `roles`; the guards
// fall back to `[role]` when parsing those.
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  roles?: UserRole[];
  iat?: number;
  exp?: number;
}

// What controllers receive via @CurrentUser(). Intentionally minimal — use
// UsersService.findById if you need the full document.
export interface AuthUser {
  id: string;
  email: string;
  // Primary role (first entry of `roles`). Retained as a distinct field so
  // existing role-based UI hints (landing page, sidebar) keep working
  // untouched.
  role: UserRole;
  // Full set of roles this session may act as. Always includes `role`.
  roles: UserRole[];
}
