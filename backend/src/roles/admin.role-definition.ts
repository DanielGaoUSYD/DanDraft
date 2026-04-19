
import { UserRole } from '../users/user-role.enum';

export const adminDemoUserSeed = {
  email: 'admin@cas.local',
  role: UserRole.ADMIN,
} as const;

export function matchAdminLoginRedirect(role: UserRole): string | undefined {
  return role === UserRole.ADMIN ? '/admin' : undefined;
}
