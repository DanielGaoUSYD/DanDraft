// User self-service + admin management endpoints.
// Every route is guarded by JwtAuthGuard; admin-only routes additionally
// run through RolesGuard with @Roles(admin).

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { Roles } from '../common/auth/roles.decorator';
import { RolesGuard } from '../common/auth/roles.guard';
import { AuthUser } from '../common/auth/auth.types';
import { UserRole } from '../roles/user-role.enum';
import { AdminCreateUserDto } from './dto/admin-create-user.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // -------- Current user (self-service) --------

  @Get('me')
  getMe(@CurrentUser() actor: AuthUser) {
    return this.users.getMe(actor);
  }

  @Patch('me')
  updateMe(@CurrentUser() actor: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.updateMe(actor, dto);
  }

  @Post('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() actor: AuthUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.users.changePassword(actor, dto);
  }

  // -------- Admin management --------

  @Get()
  @Roles(UserRole.ADMIN)
  list(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('role') role?: UserRole,
    @Query('search') search?: string,
  ) {
    return this.users.adminList({
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      role,
      search,
    });
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  adminCreate(@Body() dto: AdminCreateUserDto) {
    return this.users.adminCreate(dto);
  }

  /**
   * Bulk import users from a CSV spreadsheet.
   *
   * - multipart/form-data, field `file` (CSV) + optional `dryRun`.
   * - 5 MB hard cap keeps a malicious / runaway upload from taking the
   *   service down; a legitimate class roster fits comfortably under it.
   * - Response body is a per-row report (see BulkUploadResult); the HTTP
   *   status is always 200 as long as the CSV could be parsed — partial
   *   failures are communicated in the body, not the status code.
   */
  @Post('bulk-upload')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  bulkUpload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('dryRun') dryRun?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Missing file upload (field "file").');
    }
    // Accept both `true` and `"true"`; default false when absent.
    const isDryRun = dryRun === 'true' || dryRun === '1';
    return this.users.bulkUpload(file.buffer, { dryRun: isDryRun });
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  adminFindOne(@Param('id') id: string) {
    return this.users.adminFindById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  adminUpdate(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return this.users.adminUpdate(actor, id, dto);
  }
}
