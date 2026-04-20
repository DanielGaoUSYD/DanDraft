// Role decorator: declare allowed roles on a route, evaluated by RolesGuard.
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../roles/user-role.enum';

export const ROLES_KEY = 'cas:allowedRoles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
