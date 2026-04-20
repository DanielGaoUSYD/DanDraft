// Admin Data Explorer HTTP surface.
//
// Two routes, both admin-only and read-only:
//   GET /admin/explorer/tables            -> list of browsable tables
//   GET /admin/explorer/tables/:name      -> paginated rows of one table
//
// There is intentionally no POST / PATCH / DELETE here. Mutation of any
// collection must go through its domain module (UsersController,
// ProjectsController, ...), which enforces validation, logs the actor
// and preserves soft-delete semantics.

import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { UserRole } from '../../roles/user-role.enum';
import { AdminExplorerService } from './admin-explorer.service';

@Controller('admin/explorer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminExplorerController {
  constructor(private readonly explorer: AdminExplorerService) {}

  @Get('tables')
  listTables() {
    return this.explorer.listTables();
  }

  @Get('tables/:name')
  getTable(
    @Param('name') name: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.explorer.getTablePage(
      name,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 50,
    );
  }
}
