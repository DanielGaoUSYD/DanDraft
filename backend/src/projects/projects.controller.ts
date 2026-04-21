// HTTP layer for the project proposals module. All authorization is declared
// via @UseGuards(JwtAuthGuard, RolesGuard) plus @Roles(...).

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/auth/optional-jwt-auth.guard';
import { Roles } from '../common/auth/roles.decorator';
import { RolesGuard } from '../common/auth/roles.guard';
import { AuthUser } from '../common/auth/auth.types';
import { UserRole } from '../roles/user-role.enum';
import { CastVoteDto } from './dto/cast-vote.dto';
import { CreateLifecycleRequestDto } from './dto/create-lifecycle-request.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { ExportProjectsDto } from './dto/export-projects.dto';
import { GuestSubmitProjectDto } from './dto/guest-submit-project.dto';
import { ListProjectsDto } from './dto/list-projects.dto';
import { ResolveLifecycleRequestDto } from './dto/resolve-lifecycle-request.dto';
import { SponsorConfirmDto } from './dto/sponsor-confirm.dto';
import { UpdateLifecycleStatusDto } from './dto/update-status.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  // 2.4 Submit project proposal (sponsor or admin)
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SPONSOR, UserRole.ADMIN)
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: AuthUser) {
    return this.projects.createBySponsorOrAdmin(dto, user);
  }

  // 2.4 Guest submission (no token required)
  @Post('guest-submissions')
  @HttpCode(HttpStatus.CREATED)
  guestSubmit(@Body() dto: GuestSubmitProjectDto) {
    return this.projects.createByGuest(dto);
  }

  // 2.2 Project proposals directory (any signed-in role)
  @Get()
  @UseGuards(JwtAuthGuard)
  list(@Query() query: ListProjectsDto, @CurrentUser() user: AuthUser) {
    return this.projects.list(query, user);
  }

  // CSV export of the directory using the same filters.
  @Get('export')
  @UseGuards(JwtAuthGuard)
  async exportCsv(
    @Query() query: ExportProjectsDto,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const result = await this.projects.exportCsv(query, user);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.body);
  }

  // 2.3 Project proposal details. Optional auth so guests can also view
  // shared links; the service masks instructorNotes / guestContact for
  // students and unauthenticated viewers.
  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  detail(@Param('id') id: string, @CurrentUser() user?: AuthUser) {
    return this.projects.findOne(id, user);
  }

  // Update project (sponsor for own draft, instructor for instructorNotes only, admin for everything).
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SPONSOR, UserRole.INSTRUCTOR, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.update(id, dto, user);
  }

  // Admin approves a guest submission - moves to pending_sponsor_confirmation
  // and triggers an approval email to the guest contact.
  @Post(':id/approve-guest')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  approveGuest(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.projects.approveGuestSubmission(id, user);
  }

  // Admin binds sponsor or the bound sponsor confirms submission → `submitted`.
  @Post(':id/sponsor-confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SPONSOR)
  sponsorConfirm(
    @Param('id') id: string,
    @Body() dto: SponsorConfirmDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.confirmSponsor(id, dto, user);
  }

  // Sponsor backs out of `pending_sponsor_confirmation` into `draft`.
  @Post(':id/sponsor-withdraw-to-draft')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SPONSOR)
  sponsorWithdrawToDraft(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.sponsorWithdrawToDraftFromConfirmation(id, user);
  }

  // Draft → submitted (sponsor owner or admin). Used after editing a withdrawn draft.
  @Post(':id/submit-for-review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SPONSOR, UserRole.ADMIN)
  submitDraftForReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.submitDraftForReview(id, user);
  }

  // Sponsor requests withdraw-to-draft or close (admin must resolve).
  @Post(':id/lifecycle-requests')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SPONSOR)
  submitLifecycleRequest(
    @Param('id') id: string,
    @Body() dto: CreateLifecycleRequestDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.submitLifecycleRequest(id, dto, user);
  }

  @Post(':id/lifecycle-requests/:requestId/resolve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  resolveLifecycleRequest(
    @Param('id') id: string,
    @Param('requestId') requestId: string,
    @Body() dto: ResolveLifecycleRequestDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.resolveLifecycleRequest(id, requestId, dto, user);
  }

  // Admin updates lifecycle / release state directly (escape hatch).
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  changeStatus(
    @Param('id') id: string,
    @Body() dto: UpdateLifecycleStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.updateStatus(id, dto, user);
  }

  // Admin soft delete (sets deletedAt). Standard list/detail routes hide
  // soft-deleted rows; admins can opt in with includeDeleted=true to view
  // and restore them.
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.projects.softDelete(id, user);
  }

  // Admin restore: clears deletedAt, returning the project to normal listings.
  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  restore(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.projects.restore(id, user);
  }

  // Student casts a preference vote (1, 2, or 3). Recomputes counters and popularity.
  @Post(':id/votes')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.STUDENT)
  castVote(
    @Param('id') id: string,
    @Body() dto: CastVoteDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.castVote(id, dto, user);
  }
}
