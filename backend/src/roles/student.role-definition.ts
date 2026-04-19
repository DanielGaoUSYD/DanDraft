import { UserRole } from '../users/user-role.enum';

export const studentDemoUserSeed = {
  email: 'student@cas.local',
  role: UserRole.STUDENT,
} as const;

export function matchStudentLoginRedirect(role: UserRole): string | undefined {
  return role === UserRole.STUDENT ? '/student' : undefined;
}
