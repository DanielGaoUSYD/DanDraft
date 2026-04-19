/**
 * Sponsor：After a successful login, the front end will redirect to the corresponding path
 */
import { UserRole } from '../users/user-role.enum';

export const sponsorDemoUserSeed = {
  email: 'sponsor@cas.local',
  role: UserRole.SPONSOR,
} as const;

export function matchSponsorLoginRedirect(role: UserRole): string | undefined {
  return role === UserRole.SPONSOR ? '/sponsor' : undefined;
}
