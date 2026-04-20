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
import { AuthUser } from '../common/auth/auth.types';
import { EmailService } from '../common/email/email.service';
import { PROJECT_ERRORS, VOTE_ERRORS } from '../common/errors/error-messages';
import { UserRole } from '../roles/user-role.enum';
import { UsersService } from '../users/users.service';
import { CastVoteDto } from './dto/cast-vote.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { ExportProjectsDto } from './dto/export-projects.dto';
import { GuestSubmitProjectDto } from './dto/guest-submit-project.dto';
import { ListProjectsDto } from './dto/list-projects.dto';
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
    if (doc.deletedAt && viewer?.role !== UserRole.ADMIN) {
      throw new NotFoundException(PROJECT_ERRORS.NOT_FOUND);
    }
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
      actor.role !== UserRole.INSTRUCTOR &&
      actor.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(PROJECT_ERRORS.INSTRUCTOR_NOTES_RESTRICTED);
    }

    Object.assign(project, sanitized);
    if (
      dto.instructorNotes !== undefined &&
      (actor.role === UserRole.INSTRUCTOR || actor.role === UserRole.ADMIN)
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
    // "My proposals". Provisioning failures (e.g. the email is already bound
    // to a non-sponsor role) are logged but never block the approval.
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
    this.assertAdmin(actor);
    const project = await this.loadOrThrow(id);
    if (
      project.lifecycleStatus !==
      ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION
    ) {
      throw new BadRequestException(
        PROJECT_ERRORS.SPONSOR_CONFIRMATION_REQUIRED(project.lifecycleStatus),
      );
    }

    // Three legal paths:
    //  1) Body provides sponsorId -> overwrite (admin is re-binding the sponsor).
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

    project.lifecycleStatus = ProjectLifecycleStatus.SUBMITTED;
    project.guestContact = null;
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
      project.lifecycleStatus = dto.lifecycleStatus;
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
    if (actor.role !== UserRole.STUDENT) {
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
    if (actor.role === UserRole.SPONSOR) {
      return new Types.ObjectId(actor.id);
    }
    if (actor.role === UserRole.ADMIN && dto.sponsorId) {
      return new Types.ObjectId(dto.sponsorId);
    }
    return null;
  }

  private stripPrivilegedFields<T extends object>(dto: T, actor: AuthUser): T {
    if (actor.role === UserRole.ADMIN) return { ...dto };
    const clone = { ...dto } as Record<string, unknown>;
    delete clone.sponsorId;
    delete clone.releaseState;
    delete clone.status;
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

    // Multi-value `lifecycleStatuses` takes precedence over the single-value
    // `lifecycleStatus` when both are supplied.
    if (query.lifecycleStatuses) {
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
    if (query.createdById && viewer?.role === UserRole.ADMIN) {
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
      if (viewer?.role === UserRole.ADMIN) {
        if (!Types.ObjectId.isValid(raw)) {
          throw new BadRequestException(PROJECT_ERRORS.INVALID_SPONSOR_ID);
        }
        return raw;
      }
      return viewer?.id && raw === viewer.id ? viewer.id : null;
    };
    if (query.sponsorId) {
      const targetId = resolveSponsorParam(query.sponsorId);
      if (targetId) filter.sponsor = new Types.ObjectId(targetId);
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
      viewer?.role === UserRole.ADMIN && query.includeDeleted === 'true';
    if (!includeDeleted) {
      filter.deletedAt = null;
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
    const shouldMask = !viewer || viewer.role === UserRole.STUDENT;
    if (!shouldMask) return doc;
    const masked: Record<string, unknown> = { ...doc };
    delete masked.instructorNotes;
    delete masked.guestContact;
    return masked;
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
    if (actor.role === UserRole.ADMIN) return;
    // instructor can only write instructorNotes; the field-level check happens
    // in update(), so simply allow them through the edit gate here.
    if (actor.role === UserRole.INSTRUCTOR) return;
    if (actor.role === UserRole.SPONSOR) {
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
    if (actor.role !== UserRole.ADMIN) {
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
        lifecycleStatus: ProjectLifecycleStatus.SUBMITTED,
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
        lifecycleStatus: ProjectLifecycleStatus.SUBMITTED,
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
