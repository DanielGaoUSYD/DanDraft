// Optional JWT guard for routes that allow guests:
//   - if a valid bearer token is present, req.user is populated
//   - if missing or invalid, the request is still allowed through

import { CanActivate, ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthUser, JwtPayload } from './auth.types';

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(OptionalJwtAuthGuard.name);

  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers['authorization'];
    if (!header || typeof header !== 'string') return true;
    const [scheme, token] = header.split(' ');
    if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return true;
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token.trim());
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
    } catch (err) {
      // Invalid tokens do not block access on optional routes; just skip.
      this.logger.debug(`Optional JWT ignored: ${(err as Error).message}`);
    }
    return true;
  }
}
