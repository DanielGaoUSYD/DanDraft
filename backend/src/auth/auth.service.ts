import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { matchAdminLoginRedirect } from '../roles/admin.role-definition';
import { matchInstructorLoginRedirect } from '../roles/instructor.role-definition';
import { matchSponsorLoginRedirect } from '../roles/sponsor.role-definition';
import { matchStudentLoginRedirect } from '../roles/student.role-definition';
import { UserRole } from '../users/user-role.enum';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    if (
      this.config.get<string>('NODE_ENV') === 'production' &&
      !this.config.get<string>('JWT_SECRET')
    ) {
      throw new Error('JWT_SECRET must be set in production');
    }
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await this.users.validatePassword(user, dto.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwt.sign(payload),
      token_type: 'Bearer' as const,
      expires_in: this.parseExpiresInSeconds(),
      user: {
        id: String(user._id),
        email: user.email,
        role: user.role,
      },
      redirectPath: this.resolveLoginRedirectPath(user.role),
    };
  }

  /**
   * 按角色解析登录后前端路径；各分支实现拆在 `src/roles/*.role-definition.ts` 四个文件中。
   */
  private resolveLoginRedirectPath(role: UserRole): string {
    const path =
      matchAdminLoginRedirect(role) ??
      matchStudentLoginRedirect(role) ??
      matchSponsorLoginRedirect(role) ??
      matchInstructorLoginRedirect(role);
    if (!path) {
      throw new Error(`No login redirect configured for role: ${role}`);
    }
    return path;
  }

  private parseExpiresInSeconds(): number {
    const raw = this.config.get<string>('JWT_EXPIRES_IN') || '7d';
    const m = /^(\d+)([dhms])$/.exec(raw.trim());
    if (!m) {
      return 7 * 24 * 3600;
    }
    const n = Number(m[1]);
    const u = m[2];
    switch (u) {
      case 's':
        return n;
      case 'm':
        return n * 60;
      case 'h':
        return n * 3600;
      case 'd':
        return n * 86400;
      default:
        return 7 * 24 * 3600;
    }
  }
}
