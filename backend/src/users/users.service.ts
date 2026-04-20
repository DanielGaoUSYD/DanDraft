import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Connection, Model, Types } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { parse as parseCsv } from 'csv-parse/sync';
import { AuthUser } from '../common/auth/auth.types';
import { USER_ERRORS } from '../common/errors/error-messages';
import {
  BulkUploadCreatedRow,
  BulkUploadErrorRow,
  BulkUploadResult,
  BulkUploadSkippedRow,
} from './dto/bulk-upload.dto';
import { adminDemoUserSeed } from '../roles/admin.role-definition';
import { instructorDemoUserSeed } from '../roles/instructor.role-definition';
import { sponsorDemoUserSeed } from '../roles/sponsor.role-definition';
import { studentDemoUserSeed } from '../roles/student.role-definition';
import { UserRole } from '../roles/user-role.enum';
import { AdminCreateUserDto } from './dto/admin-create-user.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { User, UserDocument, UserStatus } from './schemas/user.schema';

/** Demo accounts aggregated from each role's definition file (used only when SEED_DEMO_USERS is on). */
const DEMO_ACCOUNTS: { email: string; role: UserRole }[] = [
  adminDemoUserSeed,
  studentDemoUserSeed,
  sponsorDemoUserSeed,
  instructorDemoUserSeed,
];

const SPONSOR_NO_COUNTER_KEY = 'sponsor.no';

// Safe view sent to the frontend: passwordHash must never be exposed.
export type SafeUser = Omit<UserDocument, 'passwordHash'> & {
  _id: string;
  passwordHash?: never;
};

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Backfill `roles` for users that predate the multi-role migration.
    // Cheap (one updateMany) and idempotent — runs on every boot.
    await this.backfillRolesIfMissing();
    await this.seedDemoUsersIfEnabled();
  }

  // ============================================================
  // Basic reads
  // ============================================================

  async findByEmail(email: string): Promise<UserDocument | null> {
    const normalized = email.toLowerCase().trim();
    return this.userModel.findOne({ email: normalized }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.userModel.findById(id).exec();
  }

  async validatePassword(
    user: UserDocument,
    plainPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, user.passwordHash);
  }

  // ============================================================
  // Self-service profile read / write
  // ============================================================

  async getMe(actor: AuthUser): Promise<Record<string, unknown>> {
    const doc = await this.findById(actor.id);
    if (!doc) throw new NotFoundException(USER_ERRORS.NOT_FOUND);
    return this.toSafe(doc);
  }

  async updateMe(
    actor: AuthUser,
    dto: UpdateMeDto,
  ): Promise<Record<string, unknown>> {
    const doc = await this.findById(actor.id);
    if (!doc) throw new NotFoundException(USER_ERRORS.NOT_FOUND);

    if (dto.name !== undefined) doc.name = dto.name;
    if (dto.preferredName !== undefined) doc.preferredName = dto.preferredName;
    if (dto.gender !== undefined) doc.gender = dto.gender;

    // Only the caller's own role profile is writable here; sub-documents for
    // other roles are ignored even if supplied.
    if (
      actor.role === UserRole.STUDENT &&
      dto.studentProfile !== undefined
    ) {
      doc.studentProfile = { ...(doc.studentProfile ?? {}), ...dto.studentProfile };
    }
    if (
      actor.role === UserRole.SPONSOR &&
      dto.sponsorProfile !== undefined
    ) {
      doc.sponsorProfile = { ...(doc.sponsorProfile ?? {}), ...dto.sponsorProfile };
    }
    if (
      actor.role === UserRole.INSTRUCTOR &&
      dto.instructorProfile !== undefined
    ) {
      doc.instructorProfile = {
        ...(doc.instructorProfile ?? {}),
        ...dto.instructorProfile,
      };
    }

    await doc.save();
    return this.toSafe(doc);
  }

  async changePassword(
    actor: AuthUser,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const doc = await this.findById(actor.id);
    if (!doc) throw new NotFoundException(USER_ERRORS.NOT_FOUND);
    const ok = await bcrypt.compare(dto.currentPassword, doc.passwordHash);
    if (!ok) {
      throw new BadRequestException(USER_ERRORS.CURRENT_PASSWORD_WRONG);
    }
    doc.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await doc.save();
  }

  // ============================================================
  // Admin-only: list / manage other users
  // ============================================================

  async adminList(params: {
    page?: number;
    pageSize?: number;
    role?: UserRole;
    search?: string;
  }): Promise<{
    items: Record<string, unknown>[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(params.pageSize) || 20));
    const filter: Record<string, unknown> = {};
    if (params.role) filter.role = params.role;
    if (params.search && params.search.trim()) {
      // Search fields: email / name / preferredName / sponsorProfile.company.
      // Broadened based on feedback: sponsors often only remember the company
      // name, students often only remember their preferred name.
      // Escape regex metacharacters so user input is treated as a literal.
      const q = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = { $regex: q, $options: 'i' };
      filter.$or = [
        { email: rx },
        { name: rx },
        { preferredName: rx },
        { 'sponsorProfile.company': rx },
      ];
    }
    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);
    return {
      items: items.map((d) => this.toSafe(d)),
      page,
      pageSize,
      total,
      // Mirrors the Projects list contract: when total=0 return 0 so the
      // frontend pagination bar never renders "Page 1 / 0".
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    };
  }

  /**
   * Admin-only: create a new user account.
   * - 409 on email conflict.
   * - Generates a one-time temporary password: only the bcrypt hash is
   *   persisted; the plaintext is returned in the response body and logged once.
   * - For sponsor accounts, allocates a monotonically increasing sponsorNo.
   *
   * The returned `temporaryPassword` must be displayed exactly once by the
   * caller (admin UI) and never persisted client-side.
   */
  async adminCreate(
    dto: AdminCreateUserDto,
  ): Promise<{ user: Record<string, unknown>; temporaryPassword: string }> {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) {
      throw new ConflictException(USER_ERRORS.EMAIL_IN_USE);
    }

    const temporaryPassword = randomBytes(12).toString('base64url');
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    // Sponsor accounts always receive an auto-allocated sponsorNo; the DTO
    // intentionally doesn't expose it, and this mirrors the logic used by
    // upsertSponsorFromGuest.
    let sponsorProfileForStorage: Record<string, unknown> | undefined;
    if (dto.sponsorProfile) {
      const { lastContact, ...rest } = dto.sponsorProfile;
      sponsorProfileForStorage = { ...rest };
      if (lastContact) {
        sponsorProfileForStorage.lastContact = new Date(lastContact);
      }
    }
    if (dto.role === UserRole.SPONSOR) {
      try {
        const sponsorNo = await this.nextSponsorNo();
        sponsorProfileForStorage = {
          ...(sponsorProfileForStorage ?? {}),
          sponsorNo,
        };
      } catch (err) {
        this.logger.warn(
          `Failed to allocate sponsorNo for ${email}: ${(err as Error).message}`,
        );
      }
    }

    // Normalise multi-role input: ensure the primary role is always
    // included in `roles`. Falls back to [role] when the caller sends
    // nothing, which matches single-role accounts.
    const normalisedRoles = this.normaliseRoles(dto.role, dto.roles);

    const created = await this.userModel.create({
      email,
      passwordHash,
      role: dto.role,
      roles: normalisedRoles,
      name: dto.name?.trim() || undefined,
      preferredName: dto.preferredName?.trim() || undefined,
      gender: dto.gender,
      status: dto.status,
      studentProfile: dto.studentProfile,
      sponsorProfile: sponsorProfileForStorage,
      instructorProfile: dto.instructorProfile,
    });

    this.logger.log(
      `Admin created user ${email} (role=${dto.role}). Temp password: ${temporaryPassword}`,
    );
    return { user: this.toSafe(created), temporaryPassword };
  }

  async adminFindById(id: string): Promise<Record<string, unknown>> {
    const doc = await this.findById(id);
    if (!doc) throw new NotFoundException(USER_ERRORS.NOT_FOUND);
    return this.toSafe(doc);
  }

  async adminUpdate(
    actor: AuthUser,
    id: string,
    dto: AdminUpdateUserDto,
  ): Promise<Record<string, unknown>> {
    const doc = await this.findById(id);
    if (!doc) throw new NotFoundException(USER_ERRORS.NOT_FOUND);

    // Prevent admins from changing their own role/status so they can't lock
    // themselves out. The same safeguard applies to `roles`: an admin
    // editing themselves may not drop UserRole.ADMIN from the list.
    if (String(doc._id) === actor.id) {
      if (dto.role !== undefined && dto.role !== doc.role) {
        throw new ForbiddenException(USER_ERRORS.SELF_ROLE_CHANGE_FORBIDDEN);
      }
      if (dto.status !== undefined && dto.status !== doc.status) {
        throw new ForbiddenException(USER_ERRORS.SELF_STATUS_CHANGE_FORBIDDEN);
      }
      if (dto.roles !== undefined && !dto.roles.includes(UserRole.ADMIN)) {
        throw new ForbiddenException(USER_ERRORS.SELF_ROLE_CHANGE_FORBIDDEN);
      }
    }

    if (dto.name !== undefined) doc.name = dto.name;
    if (dto.preferredName !== undefined) doc.preferredName = dto.preferredName;
    if (dto.gender !== undefined) doc.gender = dto.gender;
    if (dto.status !== undefined) doc.status = dto.status;
    if (dto.role !== undefined) doc.role = dto.role;

    // Apply role changes last so the final `roles` value reflects both
    // `role` and `roles` updates from the same request. The pre-save hook
    // guarantees primary-role membership; we just feed it a clean list.
    if (dto.role !== undefined || dto.roles !== undefined) {
      doc.roles = this.normaliseRoles(doc.role, dto.roles ?? doc.roles);
    }

    if (dto.studentProfile !== undefined) {
      doc.studentProfile = {
        ...(doc.studentProfile ?? {}),
        ...dto.studentProfile,
      };
    }
    if (dto.sponsorProfile !== undefined) {
      // The DTO delivers lastContact as an ISO string but the schema stores a
      // Date; pull it out and coerce manually.
      const { lastContact, ...restSponsor } = dto.sponsorProfile;
      const next = { ...(doc.sponsorProfile ?? {}), ...restSponsor };
      if (lastContact) {
        next.lastContact = new Date(lastContact);
      }
      doc.sponsorProfile = next;
    }
    if (dto.instructorProfile !== undefined) {
      doc.instructorProfile = {
        ...(doc.instructorProfile ?? {}),
        ...dto.instructorProfile,
      };
    }

    await doc.save();
    return this.toSafe(doc);
  }

  // ============================================================
  // Admin-only: bulk upload users from a CSV file
  // ============================================================

  /**
   * Parse a CSV buffer and create one user per data row.
   *
   * CSV contract (case-insensitive header row):
   *   - email    (required) – unique, normalised to lowercase
   *   - role     (required) – one of UserRole values
   *   - roles    (optional) – comma- or pipe-separated list of additional
   *                            roles (primary `role` is auto-included)
   *   - name     (optional)
   *   - preferredName (optional)
   *
   * Semantics:
   *   - "Best effort" mode: every row is processed independently; a bad
   *     row does not abort the run. The caller sees a per-row report.
   *   - When `dryRun=true`, nothing is persisted — the method still
   *     performs validation and duplicate-email checks so the UI can
   *     present a confident preview.
   *   - Successful rows return a one-time temporary password the admin
   *     must deliver out-of-band. The plaintext lives only in the
   *     response body + one logger.log line (matches adminCreate).
   */
  async bulkUpload(
    buffer: Buffer,
    options: { dryRun: boolean },
  ): Promise<BulkUploadResult> {
    let rows: Record<string, string>[] = [];
    try {
      rows = parseCsv(buffer, {
        columns: (header: string[]) =>
          header.map((h) => h.trim().replace(/^\uFEFF/, '')),
        skip_empty_lines: true,
        trim: true,
        bom: true,
      }) as Record<string, string>[];
    } catch (err) {
      // A malformed CSV means we cannot report per-row. Surface one
      // pseudo-row "row 0" so the UI shows a single clear error instead
      // of an empty summary.
      return {
        dryRun: options.dryRun,
        summary: { total: 0, created: 0, skipped: 0, errors: 1 },
        created: [],
        skipped: [],
        errors: [
          {
            row: 0,
            reason: 'csv_parse_failed',
            detail: (err as Error).message,
          },
        ],
      };
    }

    const created: BulkUploadCreatedRow[] = [];
    const skipped: BulkUploadSkippedRow[] = [];
    const errors: BulkUploadErrorRow[] = [];

    // Track emails already seen within this upload so duplicates inside
    // the same CSV don't silently win the race against each other; we
    // also check the database before inserting.
    const seenEmails = new Set<string>();

    // Allowed roles, lowercased, used for case-insensitive lookups.
    const validRoles = new Set(Object.values(UserRole) as string[]);

    for (let i = 0; i < rows.length; i++) {
      // 1-based row number matching what a user sees in their spreadsheet
      // (row 1 = first data row after the header).
      const rowNum = i + 1;
      const raw = rows[i];

      const emailRaw = (raw.email ?? '').trim().toLowerCase();
      const roleRaw = (raw.role ?? '').trim().toLowerCase();
      const rolesRaw = (raw.roles ?? '').trim();
      const nameRaw = (raw.name ?? '').trim();
      const preferredNameRaw = (raw.preferredName ?? '').trim();

      if (!emailRaw) {
        errors.push({ row: rowNum, reason: 'missing_email', raw });
        continue;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
        errors.push({ row: rowNum, reason: 'invalid_email', raw });
        continue;
      }
      if (!roleRaw) {
        errors.push({ row: rowNum, reason: 'missing_role', raw });
        continue;
      }
      if (!validRoles.has(roleRaw)) {
        errors.push({ row: rowNum, reason: 'invalid_role', detail: roleRaw, raw });
        continue;
      }

      // Parse optional additional roles. Accept either comma or pipe as
      // the separator so admins who export from Excel (which quotes
      // comma-containing cells) can use `|` without wrapping in quotes.
      let extraRoles: UserRole[] = [];
      if (rolesRaw) {
        const parts = rolesRaw
          .split(/[,|]/)
          .map((p) => p.trim().toLowerCase())
          .filter(Boolean);
        const badRole = parts.find((p) => !validRoles.has(p));
        if (badRole) {
          errors.push({
            row: rowNum,
            reason: 'invalid_roles',
            detail: badRole,
            raw,
          });
          continue;
        }
        extraRoles = parts as UserRole[];
      }

      if (seenEmails.has(emailRaw)) {
        skipped.push({
          row: rowNum,
          email: emailRaw,
          reason: 'duplicate_in_csv',
        });
        continue;
      }
      seenEmails.add(emailRaw);

      // Duplicate check against the database. We query per row rather
      // than batch-loading upfront because most CSVs are small and the
      // per-row latency is negligible against index-backed email lookups.
      const existing = await this.userModel
        .findOne({ email: emailRaw })
        .select({ _id: 1 })
        .lean()
        .exec();
      if (existing) {
        skipped.push({
          row: rowNum,
          email: emailRaw,
          reason: 'email_in_use',
        });
        continue;
      }

      const role = roleRaw as UserRole;
      const normalisedRoles = this.normaliseRoles(role, extraRoles);

      if (options.dryRun) {
        // Dry-run: report what *would* have happened. No password is
        // generated so admins don't accidentally rely on one that was
        // never persisted.
        created.push({
          row: rowNum,
          email: emailRaw,
          role,
          roles: normalisedRoles,
        });
        continue;
      }

      try {
        const temporaryPassword = randomBytes(12).toString('base64url');
        const passwordHash = await bcrypt.hash(temporaryPassword, 10);

        // Allocate sponsorNo for sponsor rows. Allocation failure is
        // non-fatal: the user is still created, sponsorNo left unset so
        // an admin can assign it later.
        let sponsorProfile: Record<string, unknown> | undefined;
        if (role === UserRole.SPONSOR) {
          try {
            sponsorProfile = { sponsorNo: await this.nextSponsorNo() };
          } catch (err) {
            this.logger.warn(
              `Bulk row ${rowNum}: sponsorNo allocation failed for ${emailRaw}: ${
                (err as Error).message
              }`,
            );
          }
        }

        const doc = await this.userModel.create({
          email: emailRaw,
          passwordHash,
          role,
          roles: normalisedRoles,
          name: nameRaw || undefined,
          preferredName: preferredNameRaw || undefined,
          status: UserStatus.ACTIVE,
          sponsorProfile,
        });

        this.logger.log(
          `Bulk created user ${doc.email} (role=${role}, row=${rowNum}). Temp password: ${temporaryPassword}`,
        );
        created.push({
          row: rowNum,
          email: doc.email,
          role,
          roles: normalisedRoles,
          temporaryPassword,
        });
      } catch (err) {
        // Any unexpected persistence error lands here; we still continue
        // the run so remaining rows are processed. The admin sees the
        // failure row + detail in the response.
        errors.push({
          row: rowNum,
          reason: 'create_failed',
          detail: (err as Error).message,
          raw,
        });
      }
    }

    return {
      dryRun: options.dryRun,
      summary: {
        total: rows.length,
        created: created.length,
        skipped: skipped.length,
        errors: errors.length,
      },
      created,
      skipped,
      errors,
    };
  }

  // ============================================================
  // Idempotently create or retrieve a sponsor account from a guest contact
  // ============================================================

  async upsertSponsorFromGuest(input: {
    email: string;
    name?: string;
  }): Promise<{
    user: UserDocument;
    created: boolean;
    temporaryPassword?: string;
  }> {
    const email = input.email.toLowerCase().trim();
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) {
      if (existing.role === UserRole.SPONSOR) {
        return { user: existing, created: false };
      }
      throw new ConflictException(
        `Email ${email} is already registered with role ${existing.role}; refusing to convert to sponsor`,
      );
    }

    const temporaryPassword = randomBytes(16).toString('base64url');
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    // Allocate a sponsorNo; allocation failure is non-fatal for the signup flow.
    let sponsorNo: number | undefined;
    try {
      sponsorNo = await this.nextSponsorNo();
    } catch (err) {
      this.logger.warn(
        `Failed to allocate sponsorNo for ${email}: ${(err as Error).message}`,
      );
    }

    const user = await this.userModel.create({
      email,
      passwordHash,
      role: UserRole.SPONSOR,
      roles: [UserRole.SPONSOR],
      name: input.name?.trim() || undefined,
      sponsorProfile: sponsorNo !== undefined ? { sponsorNo } : undefined,
    });
    this.logger.log(`Provisioned sponsor user from guest contact: ${email}`);
    return { user, created: true, temporaryPassword };
  }

  // ============================================================
  // Internal helpers
  // ============================================================

  private toSafe(doc: UserDocument): Record<string, unknown> {
    const obj = doc.toObject({ versionKey: false });
    // Never leak passwordHash; stringify _id so the frontend can use it directly.
    const { passwordHash: _pw, _id, ...rest } = obj as Record<string, unknown> & {
      passwordHash?: string;
      _id: unknown;
    };
    void _pw;
    return { ...rest, _id: String(_id) };
  }

  /**
   * Allocate a sponsor sequence number via the shared `counters` collection.
   * Uses the raw collection to avoid clashing with the Counter model already
   * registered by the projects module.
   */
  private async nextSponsorNo(): Promise<number> {
    const coll = this.connection.collection('counters');
    const res = await coll.findOneAndUpdate(
      { key: SPONSOR_NO_COUNTER_KEY },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' },
    );
    const doc = (res as unknown as { value?: { seq?: number } } | { seq?: number } | null) ?? null;
    // Recent mongoose drivers return the document directly from
    // findOneAndUpdate; older versions returned { value }. Handle both.
    const seq =
      (doc as { seq?: number } | null)?.seq ??
      (doc as { value?: { seq?: number } } | null)?.value?.seq;
    if (typeof seq !== 'number') {
      throw new Error('Failed to allocate sponsor number from counters');
    }
    return seq;
  }

  /**
   * Produce a clean `roles` list for persistence:
   *   - primary role is always included and placed first
   *   - duplicates collapsed while preserving declaration order
   *   - unknown enum values are dropped defensively
   * The pre-save hook on the schema runs the same normalisation, but
   * applying it here lets admin endpoints return a deterministic shape
   * without relying on a save round-trip.
   */
  private normaliseRoles(
    primary: UserRole,
    proposed: UserRole[] | undefined,
  ): UserRole[] {
    const valid = new Set(Object.values(UserRole));
    const combined = [primary, ...(Array.isArray(proposed) ? proposed : [])];
    const seen = new Set<UserRole>();
    const out: UserRole[] = [];
    for (const r of combined) {
      if (!valid.has(r)) continue;
      if (seen.has(r)) continue;
      seen.add(r);
      out.push(r);
    }
    return out;
  }

  /**
   * Populate `roles` for any users created before the multi-role migration.
   * Idempotent: a user with a non-empty `roles` array is ignored, so this is
   * safe to run on every boot. Uses updateMany with an aggregation pipeline
   * so the new value is derived from the existing `role` field in one round
   * trip rather than streaming documents back to Node.
   */
  private async backfillRolesIfMissing(): Promise<void> {
    try {
      const res = await this.userModel.updateMany(
        {
          $or: [
            { roles: { $exists: false } },
            { roles: { $size: 0 } },
          ],
        },
        [{ $set: { roles: ['$role'] } }],
      );
      const affected = (res as unknown as { modifiedCount?: number })
        .modifiedCount;
      if (typeof affected === 'number' && affected > 0) {
        this.logger.log(
          `Backfilled roles[] for ${affected} legacy user document(s).`,
        );
      }
    } catch (err) {
      // Non-fatal: guards fall back to [role] if a document is missing roles.
      this.logger.warn(
        `Roles backfill skipped: ${(err as Error).message}`,
      );
    }
  }

  /**
   * When SEED_DEMO_USERS=true, creates four role accounts if missing (idempotent).
   * Password for all: SEED_USER_PASSWORD or DemoPass123!
   */
  private async seedDemoUsersIfEnabled(): Promise<void> {
    if (this.config.get<string>('SEED_DEMO_USERS') !== 'true') {
      return;
    }
    const plain =
      this.config.get<string>('SEED_USER_PASSWORD') || 'DemoPass123!';
    const passwordHash = await bcrypt.hash(plain, 10);

    for (const { email, role } of DEMO_ACCOUNTS) {
      const res = await this.userModel.updateOne(
        { email },
        {
          $setOnInsert: {
            email,
            passwordHash,
            role,
            roles: [role],
            // Give demo accounts a default display name so their profile page isn't blank.
            name: role.charAt(0).toUpperCase() + role.slice(1) + ' Demo',
            status: UserStatus.ACTIVE,
          },
        },
        { upsert: true },
      );
      if (res.upsertedCount > 0) {
        this.logger.log(`Seeded demo user: ${email} (${role})`);
      }
    }
    this.logger.warn(
      'SEED_DEMO_USERS is on: demo accounts exist. Turn it off in production when using real users only.',
    );
  }
}
