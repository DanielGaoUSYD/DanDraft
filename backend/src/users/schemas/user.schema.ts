// Top-level User schema. On top of email / passwordHash / role, profile
// fields are grouped into per-role nested sub-documents rather than a
// single flat structure shared across roles.
// System-managed fields (sponsorNo, attendance*, etc.) also live here and
// are written by the Service layer only; self-service controllers may only
// update whitelisted fields.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { UserRole } from '../../roles/user-role.enum';

export type UserDocument = HydratedDocument<User>;

// ===== Enums: defined on the backend so frontend and backend share one set =====

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  NON_BINARY = 'Non-binary',
  PREFER_NOT_TO_SAY = 'Prefer not to say',
}

export enum DeliveryMode {
  IN_PERSON = 'in-person',
  ONLINE = 'online',
  HYBRID = 'hybrid',
}

export enum ModeOfAttendance {
  FULL_TIME = 'full-time',
  PART_TIME = 'part-time',
}

// ===== Role-specific profile sub-documents =====

@Schema({ _id: false })
export class StudentProfile {
  // Student number / unikey; admin-managed.
  @Prop({ trim: true })
  unikey?: string;

  // Class / cohort label.
  @Prop({ trim: true })
  class?: string;

  @Prop({ enum: DeliveryMode })
  deliveryMode?: DeliveryMode;

  // Weighted Average Mark; imported externally or entered by an admin.
  @Prop()
  wam?: number;

  @Prop({ enum: ModeOfAttendance })
  modeOfAttendance?: ModeOfAttendance;

  // Placeholder fields that depend on modules not yet implemented.
  @Prop({ trim: true })
  team?: string;

  @Prop({ trim: true })
  matchmakingSurvey?: string;

  @Prop({ default: 0 })
  attendanceTaken?: number;

  @Prop({ default: 0 })
  attendanceCount?: number;

  @Prop({ default: 0 })
  tempCheckCount?: number;

  @Prop({ default: 0 })
  attendanceCountCopy?: number;
}
export const StudentProfileSchema =
  SchemaFactory.createForClass(StudentProfile);

@Schema({ _id: false })
export class SponsorProfile {
  // sponsorNo is allocated from the shared `counters` collection by
  // UsersService at account creation time.
  @Prop({ index: true, sparse: true })
  sponsorNo?: number;

  @Prop({ trim: true })
  phoneContact?: string;

  @Prop({ trim: true })
  company?: string;

  @Prop({ trim: true })
  programsSupported?: string;

  // Stored as a URL string for now; revisit once real object storage /
  // file upload support is in place.
  @Prop({ trim: true })
  corporateLogo?: string;

  @Prop({ trim: true })
  tranches?: string;

  @Prop({ trim: true })
  projectBrief?: string;

  @Prop({ trim: true })
  receivedVideo?: string;

  @Prop({ trim: true })
  sponsorCategory?: string;

  // Internal notes / messages from admin to the sponsor.
  @Prop({ trim: true })
  messageToSponsor?: string;

  @Prop({ default: false })
  takenExitSurvey?: boolean;

  @Prop()
  lastContact?: Date;

  @Prop({ trim: true })
  notes?: string;
}
export const SponsorProfileSchema =
  SchemaFactory.createForClass(SponsorProfile);

@Schema({ _id: false })
export class InstructorProfile {
  @Prop({ trim: true })
  team?: string;

  @Prop({ trim: true })
  breakoutRoom?: string;
}
export const InstructorProfileSchema =
  SchemaFactory.createForClass(InstructorProfile);

// ===== Root document =====

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  // Primary role. Drives the default landing page + UI shell after login
  // and the single-value `role` surfaced by legacy consumers. Must also be
  // present in `roles` (enforced by the pre-save hook below).
  @Prop({ required: true, enum: UserRole })
  role: UserRole;

  // Effective permission set: every role the account may act as. Role guards
  // check this list (`RolesGuard` treats any intersection as a match), which
  // is how cas-16 "a user may hold more than one role" is implemented. The
  // primary `role` above is always included.
  @Prop({ type: [String], enum: UserRole, default: [] })
  roles: UserRole[];

  // Common display fields (shared by every role).
  @Prop({ trim: true })
  name?: string;

  @Prop({ trim: true })
  preferredName?: string;

  @Prop({ enum: Gender })
  gender?: Gender;

  @Prop({ enum: UserStatus, default: UserStatus.ACTIVE })
  status?: UserStatus;

  // Per-role profile sub-documents; slots for the other roles stay undefined.
  @Prop({ type: StudentProfileSchema })
  studentProfile?: StudentProfile;

  @Prop({ type: SponsorProfileSchema })
  sponsorProfile?: SponsorProfile;

  @Prop({ type: InstructorProfileSchema })
  instructorProfile?: InstructorProfile;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Keep `roles` and the primary `role` consistent regardless of how the
// document is constructed. Runs on every save / create:
//   - if `roles` is missing or empty, default it to [role]
//   - if `role` is not in `roles`, prepend it (never silently replace)
// This means callers can pass either field (or both) and the stored doc is
// always well-formed.
UserSchema.pre('save', function preSaveSyncRoles(next) {
  const self = this as unknown as { role: UserRole; roles?: UserRole[] };
  if (!Array.isArray(self.roles) || self.roles.length === 0) {
    self.roles = [self.role];
  } else if (!self.roles.includes(self.role)) {
    self.roles = [self.role, ...self.roles];
  }
  // De-duplicate while preserving order (primary role stays first).
  self.roles = Array.from(new Set(self.roles));
  next();
});
