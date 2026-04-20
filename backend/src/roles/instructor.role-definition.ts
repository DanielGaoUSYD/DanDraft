
import { UserRole } from './user-role.enum';

export const instructorDemoUserSeed = {
  email: 'instructor@cas.local',
  role: UserRole.INSTRUCTOR,
} as const;

export function matchInstructorLoginRedirect(role: UserRole): string | undefined {
  return role === UserRole.INSTRUCTOR ? '/instructor' : undefined;
}
