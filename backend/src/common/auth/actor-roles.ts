// Helpers for multi-role JWT sessions. Prefer these over comparing `actor.role`
// alone so users with secondary roles retain the right permissions.

import { UserRole } from '../../roles/user-role.enum';
import { AuthUser } from './auth.types';

/** True when `role` is in the resolved `roles` array (always non-empty). */
export function actorHasRole(actor: AuthUser | undefined, role: UserRole): boolean {
  if (!actor) return false;
  return actor.roles.includes(role);
}

/**
 * Student directory rule: callers who may hold STUDENT but not any staff/sponsor
 * privilege role use the public (released-only) catalogue unless they scope the
 * query to their own sponsor work (`mine` / `sponsorId`).
 */
export function isReleasedOnlyCatalogViewer(
  actor: AuthUser | undefined,
  query: {
    mine?: string;
    sponsorId?: string;
    excludeSponsorId?: string;
    createdById?: string;
  },
): boolean {
  if (!actor) return true;
  if (actorHasRole(actor, UserRole.ADMIN) || actorHasRole(actor, UserRole.INSTRUCTOR)) {
    return false;
  }
  if (actorHasRole(actor, UserRole.SPONSOR)) {
    if (query.mine === 'true') return false;
    if (query.sponsorId === 'me' || query.sponsorId === actor.id) return false;
    // Peer directory ("other sponsors"): same visibility rule as students.
    if (
      query.excludeSponsorId === 'me' ||
      query.excludeSponsorId === actor.id
    ) {
      return true;
    }
  }
  if (actorHasRole(actor, UserRole.STUDENT)) return true;
  return false;
}
