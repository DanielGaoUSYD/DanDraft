// ProjectsService - all business rules for the project proposals module:
// creation flows, lifecycle transitions, listing with filters, field-level
// masking, preference voting and CSV export.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, FilterQuery, Model, Types } from 'mongoose';
import { actorHasRole, isReleasedOnlyCatalogViewer } from '../common/auth/actor-roles';
import { AuthUser } from '../common/auth/auth.types';
import { EmailService } from '../common/email/email.service';
import { PROJECT_ERRORS, VOTE_ERRORS } from '../common/errors/error-messages';
import { UserRole } from '../roles/user-role.enum';
import { UsersService } from '../users/users.service';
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
import {
  CSV_COLUMNS,
  EMAIL_SUBJECTS,
  EXPORT_MAX_ROWS,
  ExportFormat,
  LIFECYCLE_TRANSITIONS,
  LIST_DEFAULT_PAGE,
  LIST_DEFAULT_PAGE_SIZE,
  PROJECT_NO_COUNTER_KEY,
  SPONSOR_EDITABLE_STATUSES,
  VOTABLE_LIFECYCLE_STATUSES,
  VOTE_RANKS,
  VOTE_WEIGHTS,
  VoteRank,
} from './projects.constants';
import { Counter, CounterDocument } from './schemas/counter.schema';
import {
  Criticality,
  DegreeType,
  Frequency,
  LifecycleRequestKind,
  LifecycleRequestStatus,
  Project,
  ProjectDocument,
  ProjectLifecycleStatus,
  ReleaseState,
} from './schemas/project.schema';
import { Vote, VoteDocument } from './schemas/vote.schema';

// Result returned to the controller for CSV export. Controller is responsible
// for setting headers and writing to the response.
export interface CsvExportResult {
  filename: string;
  contentType: string;
  body: string;
}

@Injectable()
export class ProjectsService implements OnModuleInit {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Counter.name)
    private readonly counterModel: Model<CounterDocument>,
    @InjectModel(Vote.name)
    private readonly voteModel: Model<VoteDocument>,
    private readonly config: ConfigService,
    private readonly email: EmailService,
    // Used to idempotently create/reuse a sponsor account when approving guest submissions.
    private readonly users: UsersService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.config.get<string>('SEED_DEMO_PROJECTS') !== 'true') return;
    await this.seedDemoProjects();
  }

  // ============================================================
  // Creation
  // ============================================================

  async createBySponsorOrAdmin(
    dto: CreateProjectDto,
    actor: AuthUser,
  ): Promise<ProjectDocument> {
    const sponsorId = this.resolveSponsorOnCreate(dto, actor);
    const projectNo = await this.nextProjectNo();
    const created = await this.projectModel.create({
      ...this.stripPrivilegedFields(dto, actor),
      projectNo,
      sponsor: sponsorId,
      createdBy: new Types.ObjectId(actor.id),
      lifecycleStatus: ProjectLifecycleStatus.SUBMITTED,
      guestContact: null,
    });
    return created;
  }

  async createByGuest(dto: GuestSubmitProjectDto): Promise<ProjectDocument> {
    // Drop sponsorId even if the client tries to set it.
    const { contact, sponsorId: _ignored, ...projectFields } = dto;
    void _ignored;
    const projectNo = await this.nextProjectNo();
    const created = await this.projectModel.create({
      ...projectFields,
      projectNo,
      sponsor: null,
      createdBy: null,
      lifecycleStatus: ProjectLifecycleStatus.PENDING_GUEST_REVIEW,
      guestContact: contact,
    });
    return created;
  }

  // ============================================================
  // Read
  // ============================================================

  async list(query: ListProjectsDto, viewer?: AuthUser) {
    const page = query.page ?? LIST_DEFAULT_PAGE;
    const pageSize = query.pageSize ?? LIST_DEFAULT_PAGE_SIZE;
    const filter = this.buildListFilter(query, viewer);
    const sort = this.parseSort(query.sort) ?? { createdAt: -1 as const };

    const [items, total] = await Promise.all([
      this.projectModel
        .find(filter)
        .sort(sort)
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
        .exec(),
      this.projectModel.countDocuments(filter).exec(),
    ]);

    return {
      items: items.map((p) => this.maskFieldsForViewer(p, viewer)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string, viewer?: AuthUser) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(PROJECT_ERRORS.INVALID_ID);
    }
    // The detail endpoint populates `sponsor` (ObjectId ref) into
    // { _id, email } for the UI. List endpoints keep the ObjectId string to
    // avoid N+1 populates.
    const doc = await this.projectModel
      .findById(id)
      .populate('sponsor', 'email')
      .lean()
      .exec();
    if (!doc) throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    // Soft-deleted projects: admins can still read (used by the restore flow);
    // all other roles see a 404.
    if (doc.deletedAt && !actorHasRole(viewer, UserRole.ADMIN)) {
      throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    }
    this.assertPublicDetailVisibility(doc, viewer);
    return this.maskFieldsForViewer(doc, viewer);
  }

  // ============================================================
  // Update
  // ============================================================

  async update(id: string, dto: UpdateProjectDto, actor: AuthUser) {
    const project = await this.loadOrThrow(id);
    this.assertCanEdit(project, actor);

    const sanitized = this.stripPrivilegedFields(dto, actor);

    if (
      dto.instructorNotes !== undefined &&
      !actorHasRole(actor, UserRole.INSTRUCTOR) &&
      !actorHasRole(actor, UserRole.ADMIN)
    ) {
      throw new ForbiddenException(PROJECT_ERRORS.INSTRUCTOR_NOTES_RESTRICTED);
    }

    Object.assign(project, sanitized);
    if (
      dto.instructorNotes !== undefined &&
      (actorHasRole(actor, UserRole.INSTRUCTOR) ||
        actorHasRole(actor, UserRole.ADMIN))
    ) {
      project.instructorNotes = dto.instructorNotes;
    }
    await project.save();
    return project.toObject();
  }

  // ============================================================
  // Guest approval flow
  // ============================================================

  async approveGuestSubmission(id: string, actor: AuthUser) {
    this.assertAdmin(actor);
    const project = await this.loadOrThrow(id);
    if (project.lifecycleStatus !== ProjectLifecycleStatus.PENDING_GUEST_REVIEW) {
      throw new BadRequestException(
        PROJECT_ERRORS.GUEST_REVIEW_REQUIRED(project.lifecycleStatus),
      );
    }

    // Advance the project to pending_sponsor_confirmation.
    project.lifecycleStatus =
      ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION;

    // When the guest left a contact email we idempotently provision a sponsor
    // account and pre-bind the project to it, so they can log in with the
    // emailed temporary password and immediately see the submission under
    // "My proposals".
    //
    // IMPORTANT: Provisioning failures (e.g. email already tied to a non-sponsor
    // role) are logged but **do not** roll back the lifecycle transition. The
    // document can therefore sit in `pending_sponsor_confirmation` with
    // `sponsor: null` until an admin calls sponsor-confirm with `sponsorId` or
    // the guest-email sponsor confirms (see confirmSponsor self-bind). List and
    // detail queries must recognise `guestContact.email` during this handoff,
    // not only `project.sponsor`.
    let sponsorProvisioning: {
      email: string;
      temporaryPassword?: string;
      created: boolean;
    } | null = null;

    if (project.guestContact?.email) {
      try {
        const result = await this.users.upsertSponsorFromGuest({
          email: project.guestContact.email,
          name: project.guestContact.name,
        });
        project.sponsor = result.user._id as Types.ObjectId;
        project.informedSponsor = true;
        sponsorProvisioning = {
          email: result.user.email,
          temporaryPassword: result.temporaryPassword,
          created: result.created,
        };
      } catch (err) {
        this.logger.warn(
          `Could not auto-provision sponsor account for project ${project._id}: ${(err as Error).message}. ` +
            'Admin can still bind a sponsor manually via sponsor-confirm.',
        );
      }
    }

    await project.save();

    // Send the notification email. The default EmailService transport is a
    // logging stub; swapping in real SMTP does not require changes here.
    if (project.guestContact?.email) {
      await this.email
        .send({
          to: project.guestContact.email,
          subject: EMAIL_SUBJECTS.GUEST_APPROVED,
          text: this.buildGuestApprovalEmail(project, sponsorProvisioning),
        })
        .catch((err) => {
          this.logger.error(
            `Failed to dispatch guest approval email for project ${project._id}: ${(err as Error).message}`,
          );
        });
    }
    // Return both the project and the provisioning outcome so the admin UI
    // can display the one-time temporary password in a dialog (matching the
    // behaviour of the "New user" flow, removing the need to inspect server logs).
    return {
      project: project.toObject(),
      sponsorProvisioning,
    };
  }

  async confirmSponsor(id: string, dto: SponsorConfirmDto, actor: AuthUser) {
    const project = await this.loadOrThrow(id);
    if (
      project.lifecycleStatus !==
      ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION
    ) {
      throw new BadRequestException(
        PROJECT_ERRORS.SPONSOR_CONFIRMATION_REQUIRED(project.lifecycleStatus),
      );
    }

    if (actorHasRole(actor, UserRole.ADMIN)) {
      // Three legal paths for admins:
      //  1) Body provides sponsorId -> overwrite (admin is re-binding).
      //  2) Body omits sponsorId but the project already has a sponsor
      //     pre-bound by approveGuestSubmission.
      //  3) Neither of the above -> 400.
      if (dto?.sponsorId) {
        project.sponsor = new Types.ObjectId(dto.sponsorId);
      } else if (!project.sponsor) {
        throw new BadRequestException(
          'No sponsor bound to this project; provide sponsorId in request body',
        );
      }
    } else if (actorHasRole(actor, UserRole.SPONSOR)) {
      if (dto?.sponsorId) {
        throw new BadRequestException(
          'Sponsors cannot reassign sponsorId via this endpoint',
        );
      }
      const sid = project.sponsor?.toString();
      if (sid === actor.id) {
        // already bound to this sponsor
      } else if (
        !sid &&
        this.guestContactEmailMatchesActor(project, actor)
      ) {
        // Admin approval did not persist sponsor (e.g. provisioning edge case);
        // bind on first successful confirm.
        project.sponsor = new Types.ObjectId(actor.id);
      } else {
        throw new ForbiddenException(PROJECT_ERRORS.SPONSOR_OWNER_REQUIRED);
      }
    } else {
      throw new ForbiddenException(PROJECT_ERRORS.EDIT_NOT_ALLOWED);
    }

    project.lifecycleStatus = ProjectLifecycleStatus.SUBMITTED;
    project.guestContact = null;
    await project.save();
    return project.toObject();
  }

  /**
   * Sponsor backs out of pending_sponsor_confirmation into an editable draft
   * (no admin approval required).
   */
  async sponsorWithdrawToDraftFromConfirmation(id: string, actor: AuthUser) {
    if (!actorHasRole(actor, UserRole.SPONSOR)) {
      throw new ForbiddenException(PROJECT_ERRORS.EDIT_NOT_ALLOWED);
    }
    const project = await this.loadOrThrow(id);
    if (
      project.lifecycleStatus !==
      ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION
    ) {
      throw new BadRequestException(
        PROJECT_ERRORS.SPONSOR_CONFIRMATION_REQUIRED(project.lifecycleStatus),
      );
    }
    const sid = project.sponsor?.toString();
    if (sid === actor.id) {
      // ok
    } else if (
      !sid &&
      this.guestContactEmailMatchesActor(project, actor)
    ) {
      // Same handoff as confirm: sponsor field may still be empty.
    } else {
      throw new ForbiddenException(PROJECT_ERRORS.SPONSOR_OWNER_REQUIRED);
    }
    project.lifecycleStatus = ProjectLifecycleStatus.DRAFT;
    project.guestContact = null;
    if (!project.sponsor) {
      project.sponsor = new Types.ObjectId(actor.id);
    }
    await project.save();
    return project.toObject();
  }

  /**
   * Move a draft owned by the sponsor (or any draft when caller is admin) to
   * `submitted` so admin review can resume — e.g. after withdraw-to-draft.
   */
  async submitDraftForReview(id: string, actor: AuthUser) {
    const project = await this.loadOrThrow(id);
    if (project.lifecycleStatus !== ProjectLifecycleStatus.DRAFT) {
      throw new BadRequestException(
        PROJECT_ERRORS.SUBMIT_REQUIRES_DRAFT(project.lifecycleStatus),
      );
    }
    if (actorHasRole(actor, UserRole.ADMIN)) {
      // Admin may push any draft forward for support / data fixes.
    } else if (actorHasRole(actor, UserRole.SPONSOR)) {
      const sid = project.sponsor?.toString();
      if (!sid || sid !== actor.id) {
        throw new ForbiddenException(PROJECT_ERRORS.SPONSOR_OWNER_REQUIRED);
      }
    } else {
      throw new ForbiddenException(PROJECT_ERRORS.EDIT_NOT_ALLOWED);
    }
    this.assertLifecycleTransition(
      project.lifecycleStatus,
      ProjectLifecycleStatus.SUBMITTED,
    );
    project.lifecycleStatus = ProjectLifecycleStatus.SUBMITTED;
    await project.save();
    return project.toObject();
  }

  /**
   * Sponsor withdraw-to-draft or close:
   * - In `submitted` (queue only) or `rejected`: applied immediately — no admin approval.
   * - In `under_review` or `approved`: creates a pending request for admin resolution.
   */
  async submitLifecycleRequest(
    id: string,
    dto: CreateLifecycleRequestDto,
    actor: AuthUser,
  ) {
    if (!actorHasRole(actor, UserRole.SPONSOR)) {
      throw new ForbiddenException(PROJECT_ERRORS.EDIT_NOT_ALLOWED);
    }
    const project = await this.loadOrThrow(id);
    const sid = project.sponsor?.toString();
    const sponsorOwns =
      (!!sid && sid === actor.id) ||
      (!sid && this.guestContactEmailMatchesActor(project, actor));
    if (!sponsorOwns) {
      throw new ForbiddenException(PROJECT_ERRORS.SPONSOR_OWNER_REQUIRED);
    }
    const st = project.lifecycleStatus;
    if (
      st !== ProjectLifecycleStatus.SUBMITTED &&
      st !== ProjectLifecycleStatus.UNDER_REVIEW &&
      st !== ProjectLifecycleStatus.APPROVED &&
      st !== ProjectLifecycleStatus.REJECTED
    ) {
      throw new BadRequestException(
        PROJECT_ERRORS.LIFECYCLE_REQUEST_WRONG_STATE(project.lifecycleStatus),
      );
    }
    const hasPending = project.lifecycleRequests?.some(
      (r) => r.status === LifecycleRequestStatus.PENDING,
    );
    if (hasPending) {
      throw new BadRequestException(
        PROJECT_ERRORS.LIFECYCLE_REQUEST_ALREADY_PENDING,
      );
    }

    // Instant sponsor actions: submission queue, or after admin rejection (revise or abandon).
    if (
      st === ProjectLifecycleStatus.SUBMITTED ||
      st === ProjectLifecycleStatus.REJECTED
    ) {
      if (dto.kind === LifecycleRequestKind.WITHDRAW_TO_DRAFT) {
        project.lifecycleStatus = ProjectLifecycleStatus.DRAFT;
      } else {
        // CLOSE — DTO enum is limited to withdraw_to_draft | close.
        project.lifecycleStatus = ProjectLifecycleStatus.CLOSED;
      }
      if (st === ProjectLifecycleStatus.REJECTED) {
        project.rejectionComment = undefined;
      }
      if (!project.sponsor) {
        project.sponsor = new Types.ObjectId(actor.id);
      }
      project.guestContact = null;
      await project.save();
      return project.toObject();
    }

    project.lifecycleRequests.push({
      kind: dto.kind,
      requestedBy: new Types.ObjectId(actor.id),
      requestedAt: new Date(),
      sponsorNote: dto.sponsorNote,
      status: LifecycleRequestStatus.PENDING,
    });
    await project.save();
    return project.toObject();
  }

  /** Admin approves or rejects a sponsor lifecycle request. */
  async resolveLifecycleRequest(
    id: string,
    requestId: string,
    dto: ResolveLifecycleRequestDto,
    actor: AuthUser,
  ) {
    this.assertAdmin(actor);
    if (!Types.ObjectId.isValid(requestId)) {
      throw new BadRequestException(PROJECT_ERRORS.INVALID_ID);
    }
    const project = await this.loadOrThrow(id);
    const rid = new Types.ObjectId(requestId);
    const entry = project.lifecycleRequests.find((r) => r._id?.equals(rid));
    if (!entry) {
      throw new NotFoundException(PROJECT_ERRORS.LIFECYCLE_REQUEST_NOT_FOUND);
    }
    if (entry.status !== LifecycleRequestStatus.PENDING) {
      throw new BadRequestException(PROJECT_ERRORS.LIFECYCLE_REQUEST_NOT_PENDING);
    }
    entry.status = dto.approved
      ? LifecycleRequestStatus.APPROVED
      : LifecycleRequestStatus.REJECTED;
    entry.resolvedAt = new Date();
    entry.adminNote = dto.adminNote;
    if (dto.approved) {
      if (entry.kind === LifecycleRequestKind.WITHDRAW_TO_DRAFT) {
        project.lifecycleStatus = ProjectLifecycleStatus.DRAFT;
      } else if (entry.kind === LifecycleRequestKind.CLOSE) {
        project.lifecycleStatus = ProjectLifecycleStatus.CLOSED;
      }
    }
    await project.save();
    return project.toObject();
  }

  async updateStatus(
    id: string,
    dto: UpdateLifecycleStatusDto,
    actor: AuthUser,
  ) {
    this.assertAdmin(actor);
    const project = await this.loadOrThrow(id);
    if (dto.lifecycleStatus) {
      this.assertLifecycleTransition(
        project.lifecycleStatus,
        dto.lifecycleStatus,
      );
      const prev = project.lifecycleStatus;
      project.lifecycleStatus = dto.lifecycleStatus;
      if (
        dto.lifecycleStatus === ProjectLifecycleStatus.REJECTED &&
        dto.rejectionComment !== undefined
      ) {
        project.rejectionComment = dto.rejectionComment;
      }
      if (
        prev === ProjectLifecycleStatus.REJECTED &&
        dto.lifecycleStatus !== ProjectLifecycleStatus.REJECTED
      ) {
        project.rejectionComment = undefined;
      }
    }
    if (dto.releaseState) {
      project.releaseState = dto.releaseState;
    }
    await project.save();
    return project.toObject();
  }

  // ============================================================
  // Soft delete / restore (admin only)
  // ============================================================

  async softDelete(id: string, actor: AuthUser) {
    this.assertAdmin(actor);
    const project = await this.loadOrThrow(id);
    if (project.deletedAt) {
      throw new BadRequestException(PROJECT_ERRORS.ALREADY_DELETED);
    }
    project.deletedAt = new Date();
    await project.save();
    this.logger.log(
      `Project ${project.projectNo} soft-deleted by admin ${actor.id}`,
    );
    return project.toObject();
  }

  async restore(id: string, actor: AuthUser) {
    this.assertAdmin(actor);
    // Restore has to bypass the default "treat deleted as 404" rule.
    const project = await this.loadOrThrow(id, { includeDeleted: true });
    if (!project.deletedAt) {
      throw new BadRequestException(PROJECT_ERRORS.NOT_DELETED);
    }
    project.deletedAt = null;
    await project.save();
    this.logger.log(
      `Project ${project.projectNo} restored by admin ${actor.id}`,
    );
    return project.toObject();
  }

  // ============================================================
  // Preference voting (student only)
  // ============================================================

  async castVote(projectId: string, dto: CastVoteDto, actor: AuthUser) {
    if (!actorHasRole(actor, UserRole.STUDENT)) {
      throw new ForbiddenException(VOTE_ERRORS.STUDENT_ONLY);
    }
    if (!VOTE_RANKS.includes(dto.rank as VoteRank)) {
      throw new BadRequestException(VOTE_ERRORS.INVALID_RANK);
    }
    const project = await this.loadOrThrow(projectId);
    if (!VOTABLE_LIFECYCLE_STATUSES.includes(project.lifecycleStatus)) {
      throw new BadRequestException(VOTE_ERRORS.PROJECT_NOT_VOTABLE);
    }

    const studentId = new Types.ObjectId(actor.id);
    const previous = await this.voteModel
      .findOne({ student: studentId, rank: dto.rank })
      .exec();

    // Same student is re-asserting the same vote; no work to do.
    if (previous && previous.project.equals(project._id as Types.ObjectId)) {
      const refreshed = await this.projectModel
        .findById(project._id)
        .lean()
        .exec();
      return this.maskFieldsForViewer(refreshed!, actor);
    }

    const session = await this.voteModel.db.startSession();
    try {
      await session.withTransaction(async () => {
        if (previous) {
          previous.project = project._id as Types.ObjectId;
          await previous.save({ session });
        } else {
          await this.voteModel.create(
            [
              {
                student: studentId,
                project: project._id,
                rank: dto.rank,
              },
            ],
            { session },
          );
        }
        await this.recomputeProjectVotes(project._id as Types.ObjectId, session);
        if (previous) {
          await this.recomputeProjectVotes(previous.project, session);
        }
      });
    } catch (err) {
      // Standalone Mongo (no replica set) does not support transactions; fall
      // back to non-atomic writes so local development still works.
      if (this.isTransactionUnsupported(err)) {
        if (previous) {
          previous.project = project._id as Types.ObjectId;
          await previous.save();
        } else {
          await this.voteModel.create({
            student: studentId,
            project: project._id,
            rank: dto.rank,
          });
        }
        await this.recomputeProjectVotes(project._id as Types.ObjectId);
        if (previous && !previous.project.equals(project._id as Types.ObjectId)) {
          await this.recomputeProjectVotes(previous.project);
        }
      } else {
        throw err;
      }
    } finally {
      await session.endSession();
    }

    const refreshed = await this.projectModel
      .findById(project._id)
      .lean()
      .exec();
    return this.maskFieldsForViewer(refreshed!, actor);
  }

  // ============================================================
  // Export (CSV)
  // ============================================================

  async exportCsv(query: ExportProjectsDto, viewer?: AuthUser): Promise<CsvExportResult> {
    const format = query.format ?? ExportFormat.CSV;
    if (format !== ExportFormat.CSV) {
      throw new BadRequestException(
        PROJECT_ERRORS.EXPORT_FORMAT_NOT_SUPPORTED(format),
      );
    }
    const filter = this.buildListFilter(query, viewer);
    const sort = this.parseSort(query.sort) ?? { createdAt: -1 as const };

    const docs = await this.projectModel
      .find(filter)
      .sort(sort)
      .limit(EXPORT_MAX_ROWS)
      .lean()
      .exec();

    const lines: string[] = [];
    lines.push(CSV_COLUMNS.join(','));
    for (const doc of docs) {
      const masked = this.maskFieldsForViewer(doc, viewer) as Record<
        string,
        unknown
      >;
      lines.push(
        CSV_COLUMNS.map((col) => this.csvEscape(masked[col])).join(','),
      );
    }
    return {
      filename: `projects-${new Date().toISOString().slice(0, 10)}.csv`,
      contentType: 'text/csv; charset=utf-8',
      body: lines.join('\n') + '\n',
    };
  }

  // ============================================================
  // Helpers
  // ============================================================

  private async nextProjectNo(): Promise<number> {
    const counter = await this.counterModel
      .findOneAndUpdate(
        { key: PROJECT_NO_COUNTER_KEY },
        { $inc: { seq: 1 } },
        { new: true, upsert: true },
      )
      .exec();
    return counter.seq;
  }

  private resolveSponsorOnCreate(
    dto: CreateProjectDto,
    actor: AuthUser,
  ): Types.ObjectId | null {
    if (actorHasRole(actor, UserRole.SPONSOR)) {
      return new Types.ObjectId(actor.id);
    }
    if (actorHasRole(actor, UserRole.ADMIN) && dto.sponsorId) {
      return new Types.ObjectId(dto.sponsorId);
    }
    return null;
  }

  private stripPrivilegedFields<T extends object>(dto: T, actor: AuthUser): T {
    if (actorHasRole(actor, UserRole.ADMIN)) return { ...dto };
    const clone = { ...dto } as Record<string, unknown>;
    delete clone.sponsorId;
    // Non-admins cannot set lifecycle-adjacent enums via PATCH (admin uses
    // PATCH /status). Applies to instructors too — unchanged from before.
    delete clone.releaseState;
    delete clone.status;
    // Operational flags: sponsors must not toggle via PATCH; instructors keep
    // the previous broader update surface.
    if (actorHasRole(actor, UserRole.SPONSOR)) {
      delete clone.releaseWave;
      delete clone.tranches;
      delete clone.informedSponsor;
      delete clone.taken;
    }
    return clone as T;
  }

  private buildListFilter(
    query: ListProjectsDto,
    viewer?: AuthUser,
  ): FilterQuery<ProjectDocument> {
    const filter: FilterQuery<ProjectDocument> = {};
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const publicCatalog = Boolean(
      viewer && isReleasedOnlyCatalogViewer(viewer, query),
    );

    if (
      query.needsAction === 'true' &&
      viewer &&
      actorHasRole(viewer, UserRole.ADMIN)
    ) {
      if (!filter.$and) filter.$and = [];
      filter.$and.push({
        $or: [
          {
            lifecycleStatus: {
              $in: [
                ProjectLifecycleStatus.PENDING_GUEST_REVIEW,
                ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION,
                ProjectLifecycleStatus.SUBMITTED,
                ProjectLifecycleStatus.UNDER_REVIEW,
                ProjectLifecycleStatus.APPROVED,
              ],
            },
          },
          {
            lifecycleRequests: {
              $elemMatch: { status: LifecycleRequestStatus.PENDING },
            },
          },
        ],
      });
    } else if (publicCatalog) {
      // Students (and similar catalogue viewers) always see released rows only.
      filter.lifecycleStatus = ProjectLifecycleStatus.RELEASED;
    } else if (query.lifecycleStatuses) {
      // Multi-value `lifecycleStatuses` takes precedence over the single-value
      // `lifecycleStatus` when both are supplied.
      const arr = query.lifecycleStatuses
        .split(',')
        .map((s) => s.trim())
        .filter((s): s is ProjectLifecycleStatus =>
          Object.values(ProjectLifecycleStatus).includes(
            s as ProjectLifecycleStatus,
          ),
        );
      if (arr.length > 0) filter.lifecycleStatus = { $in: arr };
    } else if (query.lifecycleStatus) {
      filter.lifecycleStatus = query.lifecycleStatus;
    }

    if (query.portfolio) filter.portfolio = query.portfolio;
    if (query.degreeType) filter.degreeType = query.degreeType;
    if (query.category) filter.category = query.category;
    if (query.criticality) filter.criticality = query.criticality;
    if (query.releaseState) filter.releaseState = query.releaseState;
    if (query.taken !== undefined) filter.taken = query.taken === 'true';
    if (query.external !== undefined) filter.external = query.external === 'true';

    if (query.mine === 'true' && viewer?.id) {
      filter.createdBy = new Types.ObjectId(viewer.id);
    }
    if (query.createdById && viewer && actorHasRole(viewer, UserRole.ADMIN)) {
      if (!Types.ObjectId.isValid(query.createdById)) {
        throw new BadRequestException(PROJECT_ERRORS.INVALID_CREATED_BY_ID);
      }
      filter.createdBy = new Types.ObjectId(query.createdById);
    }

    // sponsorId / excludeSponsorId filters:
    //   Non-admins may only supply 'me' or their own id; other values are
    //   silently ignored to prevent sponsor A from reading or excluding
    //   sponsor B's projects by crafting a request parameter.
    const resolveSponsorParam = (raw: string): string | null => {
      if (raw === 'me') return viewer?.id ?? null;
      if (viewer && actorHasRole(viewer, UserRole.ADMIN)) {
        if (!Types.ObjectId.isValid(raw)) {
          throw new BadRequestException(PROJECT_ERRORS.INVALID_SPONSOR_ID);
        }
        return raw;
      }
      return viewer?.id && raw === viewer.id ? viewer.id : null;
    };
    if (query.sponsorId) {
      const targetId = resolveSponsorParam(query.sponsorId);
      if (targetId) {
        const selfSponsorMine =
          viewer &&
          actorHasRole(viewer, UserRole.SPONSOR) &&
          targetId === viewer.id;
        if (selfSponsorMine) {
          // Align with findOne: rows bound by sponsor id OR guest handoff email
          // (sponsor may still be null after approve if upsertSponsorFromGuest failed).
          if (!filter.$and) filter.$and = [];
          const emailNorm = viewer.email.trim().toLowerCase();
          filter.$and.push({
            $or: [
              { sponsor: new Types.ObjectId(targetId) },
              {
                $and: [
                  {
                    lifecycleStatus: {
                      $in: [
                        ProjectLifecycleStatus.PENDING_GUEST_REVIEW,
                        ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION,
                      ],
                    },
                  },
                  { 'guestContact.email': emailNorm },
                  {
                    $or: [
                      { sponsor: null },
                      { sponsor: { $exists: false } },
                    ],
                  },
                ],
              },
            ],
          });
        } else {
          filter.sponsor = new Types.ObjectId(targetId);
        }
      }
    }
    if (query.excludeSponsorId) {
      const targetId = resolveSponsorParam(query.excludeSponsorId);
      if (targetId) {
        // Exclude both the caller's sponsor id and projects with no sponsor
        // (unreviewed guest submissions).
        filter.sponsor = { $ne: new Types.ObjectId(targetId) };
      }
    }

    // Soft-delete filter: only non-deleted rows by default. Admins may
    // explicitly pass includeDeleted=true to see everything.
    const includeDeleted =
      viewer &&
      actorHasRole(viewer, UserRole.ADMIN) &&
      query.includeDeleted === 'true';
    if (!includeDeleted) {
      filter.deletedAt = null;
    }

    if (!this.mayIncludeClosedProjects(viewer, query)) {
      if (!filter.$and) filter.$and = [];
      filter.$and.push({
        lifecycleStatus: { $ne: ProjectLifecycleStatus.CLOSED },
      });
    }

    return filter;
  }

  private parseSort(sort?: string): Record<string, 1 | -1> | null {
    if (!sort) return null;
    if (sort.startsWith('-')) return { [sort.slice(1)]: -1 };
    return { [sort]: 1 };
  }

  private maskFieldsForViewer(
    doc: Record<string, unknown>,
    viewer?: AuthUser,
  ) {
    const masked: Record<string, unknown> = { ...doc };
    // Primary `role` keeps masking aligned with the UI shell (student browse).
    if (!viewer || viewer.role === UserRole.STUDENT) {
      delete masked.instructorNotes;
      delete masked.guestContact;
    }
    if (this.shouldHideRejectionComment(masked, viewer)) {
      delete masked.rejectionComment;
    }
    return masked;
  }

  /** Rejection rationale is visible to admins and to the owning sponsor only. */
  private shouldHideRejectionComment(
    doc: Record<string, unknown>,
    viewer?: AuthUser,
  ): boolean {
    if (!viewer) return true;
    if (actorHasRole(viewer, UserRole.ADMIN)) return false;
    if (actorHasRole(viewer, UserRole.INSTRUCTOR)) return true;
    const sid = this.sponsorIdFromDoc(doc);
    if (
      actorHasRole(viewer, UserRole.SPONSOR) &&
      (sid === viewer.id || this.isGuestPipelineSponsorByEmail(doc, viewer))
    ) {
      return false;
    }
    return true;
  }

  private sponsorIdFromDoc(doc: Record<string, unknown>): string | null {
    const s = doc.sponsor;
    if (!s) return null;
    if (typeof s === 'string') return s;
    if (typeof s === 'object' && s !== null && '_id' in s) {
      const raw = (s as { _id: unknown })._id;
      if (raw && typeof (raw as { toString?: () => string }).toString === 'function') {
        return String((raw as { toString: () => string }).toString());
      }
    }
    return null;
  }

  /**
   * Guest handoff: `guestContact.email` matches the actor (case-insensitive).
   * Used when `project.sponsor` is not set yet or for list/detail parity.
   */
  private guestContactEmailMatchesActor(
    project: { guestContact?: { email?: string } | null },
    actor: AuthUser,
  ): boolean {
    const guestEmail = project.guestContact?.email?.trim().toLowerCase();
    if (!guestEmail) return false;
    return actor.email.trim().toLowerCase() === guestEmail;
  }

  private isGuestPipelineSponsorByEmail(
    doc: Record<string, unknown>,
    viewer: AuthUser,
  ): boolean {
    if (!actorHasRole(viewer, UserRole.SPONSOR)) return false;
    const status = doc.lifecycleStatus as ProjectLifecycleStatus | undefined;
    if (
      status !== ProjectLifecycleStatus.PENDING_GUEST_REVIEW &&
      status !== ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION
    ) {
      return false;
    }
    const gc = doc.guestContact as { email?: string } | null | undefined;
    const guestEmail = gc?.email?.trim().toLowerCase();
    if (!guestEmail) return false;
    return viewer.email.trim().toLowerCase() === guestEmail;
  }

  /**
   * Students and anonymous viewers may only load `released` proposals; staff
   * and the owning sponsor may load earlier lifecycle stages.
   */
  private assertPublicDetailVisibility(
    doc: Record<string, unknown>,
    viewer?: AuthUser,
  ): void {
    if (doc.lifecycleStatus === ProjectLifecycleStatus.RELEASED) return;
    const sponsorIdMatch =
      viewer != null &&
      actorHasRole(viewer, UserRole.SPONSOR) &&
      this.sponsorIdFromDoc(doc) === viewer.id;
    const guestEmailMatch =
      viewer != null && this.isGuestPipelineSponsorByEmail(doc, viewer);
    const allowed =
      viewer != null &&
      (actorHasRole(viewer, UserRole.ADMIN) ||
        actorHasRole(viewer, UserRole.INSTRUCTOR) ||
        sponsorIdMatch ||
        guestEmailMatch);
    if (!allowed) {
      throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    }
  }

  private mayIncludeClosedProjects(
    viewer: AuthUser | undefined,
    query: ListProjectsDto,
  ): boolean {
    if (query.includeClosed !== 'true') return false;
    if (!viewer) return false;
    if (actorHasRole(viewer, UserRole.ADMIN)) return true;
    if (
      actorHasRole(viewer, UserRole.SPONSOR) &&
      (query.mine === 'true' ||
        query.sponsorId === 'me' ||
        query.sponsorId === viewer.id)
    ) {
      return true;
    }
    return false;
  }

  private async loadOrThrow(
    id: string,
    opts: { includeDeleted?: boolean } = {},
  ): Promise<ProjectDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(PROJECT_ERRORS.INVALID_ID);
    }
    const doc = await this.projectModel.findById(id).exec();
    if (!doc) throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    // Write paths (update/vote/status/approve/...) refuse to touch
    // soft-deleted documents. Only the restore flow explicitly passes
    // includeDeleted=true to retrieve them.
    if (doc.deletedAt && !opts.includeDeleted) {
      throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    }
    return doc;
  }

  private assertCanEdit(project: ProjectDocument, actor: AuthUser): void {
    if (actorHasRole(actor, UserRole.ADMIN)) return;
    // instructor can only write instructorNotes; the field-level check happens
    // in update(), so simply allow them through the edit gate here.
    if (actorHasRole(actor, UserRole.INSTRUCTOR)) return;
    if (actorHasRole(actor, UserRole.SPONSOR)) {
      // Ownership is determined by project.sponsor only. Sponsors have no
      // self-service signup, so every path that puts a project in the
      // system ends up setting project.sponsor to the owner:
      //   - Admin creates on behalf of a sponsor -> sponsor = the assignee.
      //   - Guest submits -> admin approves -> account auto-provisioned and
      //     project pre-bound -> sponsor = the new account.
      //   - Onboarded sponsor creates a New proposal -> sponsor = themselves.
      const sponsorId = project.sponsor?.toString();
      if (
        sponsorId === actor.id &&
        SPONSOR_EDITABLE_STATUSES.includes(project.lifecycleStatus)
      ) {
        return;
      }
    }
    throw new ForbiddenException(PROJECT_ERRORS.EDIT_NOT_ALLOWED);
  }

  private assertAdmin(actor: AuthUser): void {
    if (!actorHasRole(actor, UserRole.ADMIN)) {
      throw new ForbiddenException('Admin only');
    }
  }

  private assertLifecycleTransition(
    from: ProjectLifecycleStatus,
    to: ProjectLifecycleStatus,
  ): void {
    if (!LIFECYCLE_TRANSITIONS[from].includes(to)) {
      throw new BadRequestException(
        PROJECT_ERRORS.ILLEGAL_TRANSITION(from, to),
      );
    }
  }

  /** Recount votes for a project and update votes counters and popularity. */
  private async recomputeProjectVotes(
    projectId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    const counts = { first: 0, second: 0, third: 0 };
    const aggregate = await this.voteModel
      .aggregate([
        { $match: { project: projectId } },
        { $group: { _id: '$rank', count: { $sum: 1 } } },
      ])
      .session(session ?? null)
      .exec();
    for (const row of aggregate as Array<{ _id: number; count: number }>) {
      if (row._id === 1) counts.first = row.count;
      if (row._id === 2) counts.second = row.count;
      if (row._id === 3) counts.third = row.count;
    }
    const popularity =
      counts.first * VOTE_WEIGHTS.first +
      counts.second * VOTE_WEIGHTS.second +
      counts.third * VOTE_WEIGHTS.third;
    await this.projectModel
      .updateOne(
        { _id: projectId },
        { $set: { votes: counts, popularity } },
      )
      .session(session ?? null)
      .exec();
  }

  /** Detect "Transaction numbers are only allowed on a replica set member or mongos". */
  private isTransactionUnsupported(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false;
    const message = (err as { message?: string }).message ?? '';
    const code = (err as { code?: number }).code;
    return (
      code === 20 ||
      code === 263 ||
      message.includes('Transaction numbers are only allowed') ||
      message.includes('replica set')
    );
  }

  /** Format a CSV cell value, escaping commas, quotes and newlines. */
  private csvEscape(value: unknown): string {
    if (value === undefined || value === null) return '';
    let str: string;
    if (value instanceof Date) {
      str = value.toISOString();
    } else if (typeof value === 'object') {
      str = JSON.stringify(value);
    } else {
      str = String(value);
    }
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  private buildGuestApprovalEmail(
    project: ProjectDocument,
    sponsor: {
      email: string;
      temporaryPassword?: string;
      created: boolean;
    } | null,
  ): string {
    const guestName = project.guestContact?.name ?? 'there';
    const lines: string[] = [
      `Hi ${guestName},`,
      '',
      `Your project submission "${project.name}" (#${project.projectNo}) has been approved by an administrator.`,
    ];

    if (sponsor?.created && sponsor.temporaryPassword) {
      // Newly created account: include the temporary password in the email
      // body (MVP behaviour for the seamless guest -> sponsor flow). When
      // the real email channel lands, consider switching to a one-time
      // login link / forced password change on first login instead.
      lines.push(
        '',
        'We have created a sponsor account for you so you can continue to maintain this project yourself:',
        `  Email:    ${sponsor.email}`,
        `  Password: ${sponsor.temporaryPassword}`,
        '',
        'Sign in at the CAS portal with the credentials above. You should change this password after your first login.',
      );
    } else if (sponsor && !sponsor.created) {
      // Existing sponsor account: never leak the password; just remind the
      // user that logging in will surface the project.
      lines.push(
        '',
        `Your existing sponsor account (${sponsor.email}) has been linked to this project.`,
        'Sign in at the CAS portal to view or update the proposal.',
      );
    } else {
      // Fallback copy for cases where auto-provisioning failed or
      // guestContact.email was missing. In practice we never reach the empty
      // branch because callers check the email before invoking this method.
      lines.push(
        '',
        'Please reply to this email so we can finalise your sponsor account for this project.',
      );
    }

    lines.push('', 'CAS Team');
    return lines.join('\n');
  }

  /** Demo seed - only runs when SEED_DEMO_PROJECTS=true; deduplicated by name. */
  private async seedDemoProjects(): Promise<void> {
    const demos: Array<Partial<Project>> = [
      {
        name: 'Aged Care Wearable',
        degreeType: DegreeType.POSTGRADUATE,
        portfolio: 'Aged Care',
        category: 'IoT',
        background:
          '## Background\nA wearable device for older adults to monitor key health signals at home.',
        objectives:
          '- Design a low-power sensor node\n- Deliver an MVP prototype\n- Recruit at least 5 elders for trial',
        successMeasures:
          '**Measures**: trial feedback plus dashboard for the key signals.',
        criticality: Criticality.MEDIUM,
        reportingFrequency: Frequency.WEEKLY,
        meetingFrequency: Frequency.FORTNIGHTLY,
        skillsRequired: ['Embedded C', 'BLE', 'React'],
        budgetAllocation: 'Approx. $800 for prototype and sensors',
        external: false,
        lifecycleStatus: ProjectLifecycleStatus.RELEASED,
        releaseState: ReleaseState.FINAL,
      },
      {
        name: 'Charity Engagement Platform',
        degreeType: DegreeType.UNDERGRADUATE,
        portfolio: 'Charity',
        category: 'Web App',
        background:
          '## Background\nAn online portal for a local charity to register events and accept donations.',
        objectives:
          '- Sign up / sign in\n- Browse and register for events\n- Lightweight donation flow',
        successMeasures:
          '**Measures**: 50 sign-ups within 4 weeks of launch.',
        criticality: Criticality.HIGH,
        reportingFrequency: Frequency.FORTNIGHTLY,
        meetingFrequency: Frequency.FORTNIGHTLY,
        skillsRequired: ['Next.js', 'Mongo', 'UX design'],
        budgetAllocation: 'Approx. $300 including illustration outsourcing',
        lifecycleStatus: ProjectLifecycleStatus.RELEASED,
        releaseState: ReleaseState.FINAL,
      },
      {
        name: 'Coaching Management Tool',
        degreeType: DegreeType.UNDERGRADUATE,
        portfolio: 'Coaching',
        category: 'Internal Tool',
        background:
          '## Background\nA management system that helps independent coaches track clients and sessions.',
        objectives:
          '- Client profiles\n- Session scheduling\n- Simple revenue reporting',
        successMeasures: '**Measures**: feedback from 3 active coaches.',
        criticality: Criticality.LOW,
        reportingFrequency: Frequency.MONTHLY,
        meetingFrequency: Frequency.MONTHLY,
        skillsRequired: ['React', 'NestJS'],
        external: true,
        lifecycleStatus: ProjectLifecycleStatus.PENDING_GUEST_REVIEW,
        guestContact: {
          name: 'Coach Sample',
          email: 'coach.sample@example.com',
        } as Project['guestContact'],
      },
    ];

    for (const tpl of demos) {
      const exists = await this.projectModel.exists({ name: tpl.name });
      if (exists) continue;
      const projectNo = await this.nextProjectNo();
      await this.projectModel.create({ ...tpl, projectNo });
      this.logger.log(`Seeded demo project: ${tpl.name}`);
    }
    this.logger.warn(
      'SEED_DEMO_PROJECTS is on: demo projects exist for local/demo use only.',
    );
  }
}
