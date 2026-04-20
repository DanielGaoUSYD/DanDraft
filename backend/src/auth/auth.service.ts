import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { matchAdminLoginRedirect } from '../roles/admin.role-definition';
import { matchInstructorLoginRedirect } from '../roles/instructor.role-definition';
import { matchSponsorLoginRedirect } from '../roles/sponsor.role-definition';
import { matchStudentLoginRedirect } from '../roles/student.role-definition';
import { UserRole } from '../roles/user-role.enum';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
  roles: UserRole[];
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

    // Legacy documents written before the multi-role migration may not have
    // `roles` populated yet (the backfill on UsersService boot covers them,
    // but fall back defensively in case that has not run).
    const roles =
      Array.isArray(user.roles) && user.roles.length > 0
        ? user.roles
        : [user.role];

    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      roles,
    };

    return {
      access_token: this.jwt.sign(payload),
      token_type: 'Bearer' as const,
      expires_in: this.parseExpiresInSeconds(),
      user: {
        id: String(user._id),
        email: user.email,
        role: user.role,
        // Full permission set; the frontend persists this so the router and
        // navigation can switch between role-specific shells without a
        // re-login when an admin grants additional roles.
        roles,
        // The frontend dashboard greets the user with name / preferredName;
        // it falls back to the email local part when both are empty.
        name: user.name ?? null,
        preferredName: user.preferredName ?? null,
      },
      redirectPath: this.resolveLoginRedirectPath(user.role),
    };
  }

  /**
   * Resolve the post-login frontend path based on role. Branch implementations
   * live under `src/roles/*.role-definition.ts` (one file per role).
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
