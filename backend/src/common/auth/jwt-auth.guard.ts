// Minimal JWT guard: parses `Authorization: Bearer <token>`, verifies the
// signature, and attaches the resolved user to req.user. Intentionally does
// not depend on Haoyun's AuthService so the modules can be merged later.

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
import { Request } from 'express';
import { AUTH_ERRORS } from '../errors/error-messages';
import { AuthUser, JwtPayload } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedException(AUTH_ERRORS.MISSING_BEARER_TOKEN);
    }
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      // Legacy tokens predate multi-role support and lack `roles`; fall back
      // to a single-element array so downstream guards can treat every
      // session uniformly.
      const roles =
        Array.isArray(payload.roles) && payload.roles.length > 0
          ? payload.roles
          : [payload.role];
      const user: AuthUser = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        roles,
      };
      (req as Request & { user?: AuthUser }).user = user;
      return true;
    } catch (err) {
      if (err instanceof TokenExpiredError) {
        throw new UnauthorizedException(AUTH_ERRORS.TOKEN_EXPIRED);
      }
      this.logger.debug(`JWT verify failed: ${(err as Error).message}`);
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }
  }

  private extractBearerToken(req: Request): string | null {
    const header = req.headers['authorization'];
    if (!header || typeof header !== 'string') return null;
    const [scheme, token] = header.split(' ');
    if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;
    return token.trim();
  }
}
