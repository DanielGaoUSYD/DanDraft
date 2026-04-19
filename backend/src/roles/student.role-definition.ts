/**
 * Student 角色：演示账号种子 + 登录成功后的前端跳转路径。
 * （组员 2：可在此文件提交贡献说明/调整 student 相关逻辑）
 */
import { UserRole } from '../users/user-role.enum';

export const studentDemoUserSeed = {
  email: 'student@cas.local',
  role: UserRole.STUDENT,
} as const;

export function matchStudentLoginRedirect(role: UserRole): string | undefined {
  return role === UserRole.STUDENT ? '/student' : undefined;
}
