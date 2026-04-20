// Role guard: reads @Roles(...) metadata and checks req.user.role.
// Must run after JwtAuthGuard, which populates req.user.

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AUTH_ERRORS } from '../errors/error-messages';
import { UserRole } from '../../roles/user-role.enum';
import { AuthUser } from './auth.types';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException(AUTH_ERRORS.AUTH_REQUIRED);
    }
    // Multi-role semantics: a user passes the guard if any of their roles
    // intersects the required set. `user.roles` is always populated (guards
    // fall back to [user.role] for legacy tokens), so a single check covers
    // both old and new sessions.
    const hasAny = user.roles.some((r) => required.includes(r));
    if (!hasAny) {
      throw new ForbiddenException(AUTH_ERRORS.ROLE_NOT_ALLOWED(user.role));
    }
    return true;
  }
}
