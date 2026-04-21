// Project schema. Mirrors the 35 fields in the Atlas reference table.
// Rich-text fields (background, objectives, ...) are stored as Markdown strings.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// ===== Enums (initial values from team agreement; widen if data shows otherwise) =====

export enum DegreeType {
  UNDERGRADUATE = 'UNDERGRADUATE',
  POSTGRADUATE = 'POSTGRADUATE',
}

// Health status indicator (separate from release state).
export enum ProjectStatusLight {
  GREEN = 'Green',
  AMBER = 'Amber',
  RED = 'Red',
}

// Business lifecycle: covers sponsor submission, guest submission and admin review.
export enum ProjectLifecycleStatus {
  DRAFT = 'draft',
  PENDING_GUEST_REVIEW = 'pending_guest_review',
  PENDING_SPONSOR_CONFIRMATION = 'pending_sponsor_confirmation',
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  RELEASED = 'released',
  CLOSED = 'closed',
}

// Sponsor-initiated workflow requests (withdraw to draft / close) pending admin resolution.
export enum LifecycleRequestKind {
  WITHDRAW_TO_DRAFT = 'withdraw_to_draft',
  CLOSE = 'close',
}

export enum LifecycleRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ReleaseState {
  DRAFT = 'Draft',
  FINAL = 'Final',
}

export enum Criticality {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
}

// Reused for both reportingFrequency and meetingFrequency.
export enum Frequency {
  WEEKLY = 'Weekly',
  FORTNIGHTLY = 'Fortnightly',
  MONTHLY = 'Monthly',
}

// ===== Embedded subdocuments =====

@Schema({ _id: false })
export class VoteTally {
  @Prop({ default: 0 })
  first: number;

  @Prop({ default: 0 })
  second: number;

  @Prop({ default: 0 })
  third: number;
}
const VoteTallySchema = SchemaFactory.createForClass(VoteTally);

// Captured when a guest submits a project; an admin will use these details
// to email the guest after approval (the email send itself is out of scope).
@Schema({ _id: false })
export class GuestContact {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, lowercase: true, trim: true })
  email: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true })
  organization?: string;
}
const GuestContactSchema = SchemaFactory.createForClass(GuestContact);

@Schema({ _id: true })
export class LifecycleRequest {
  _id?: Types.ObjectId;

  @Prop({ required: true, enum: LifecycleRequestKind })
  kind: LifecycleRequestKind;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  requestedBy: Types.ObjectId;

  @Prop({ type: Date, required: true })
  requestedAt: Date;

  @Prop({ trim: true })
  sponsorNote?: string;

  @Prop({
    enum: LifecycleRequestStatus,
    default: LifecycleRequestStatus.PENDING,
  })
  status: LifecycleRequestStatus;

  @Prop({ type: Date })
  resolvedAt?: Date;

  @Prop({ trim: true })
  adminNote?: string;
}
const LifecycleRequestSchema = SchemaFactory.createForClass(LifecycleRequest);

// ===== Main document =====

export type ProjectDocument = HydratedDocument<Project>;

@Schema({ timestamps: true, collection: 'projects' })
export class Project {
  // 1. Auto Increment - business id, generated from the counters collection.
  @Prop({ required: true, unique: true, index: true })
  projectNo: number;

  // 3. Project Name (display field)
  @Prop({ required: true, trim: true })
  name: string;

  // 4. Popularity - weighted score derived from preference votes; persisted for sorting.
  @Prop({ default: 0 })
  popularity: number;

  // 5-7. Preference vote counters (first/second/third)
  @Prop({ type: VoteTallySchema, default: () => ({}) })
  votes: VoteTally;

  // 8. Portfolio - free text for now; consider promoting to enum later.
  @Prop({ trim: true })
  portfolio?: string;

  // 9. DegreeType
  @Prop({ required: true, enum: DegreeType })
  degreeType: DegreeType;

  // 10. Sponsor - relation to a User. Null while a guest submission is pending.
  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  sponsor: Types.ObjectId | null;

  // 11. Informed Sponsor
  @Prop({ default: false })
  informedSponsor: boolean;

  // 12. Status (health indicator)
  @Prop({ enum: ProjectStatusLight, default: ProjectStatusLight.GREEN })
  status: ProjectStatusLight;

  // Business lifecycle status, separate from the health indicator above.
  @Prop({
    enum: ProjectLifecycleStatus,
    default: ProjectLifecycleStatus.DRAFT,
    index: true,
  })
  lifecycleStatus: ProjectLifecycleStatus;

  // 13. Release State
  @Prop({ enum: ReleaseState, default: ReleaseState.DRAFT })
  releaseState: ReleaseState;

  // 14. Release Wave
  @Prop({ trim: true })
  releaseWave?: string;

  // 15. Tranches (free text, e.g. "3 2025 - Sem/No")
  @Prop({ trim: true })
  tranches?: string;

  // 16. Taken
  @Prop({ default: false })
  taken: boolean;

  // 17. External
  @Prop({ default: false })
  external: boolean;

  // 18. Project Background (Markdown)
  @Prop({ required: true })
  background: string;

  // 19. Project Objective(s) (Markdown)
  @Prop({ required: true })
  objectives: string;

  // 20. Project Category - free text for now.
  @Prop({ trim: true })
  category?: string;

  // 21. Success Measures (Markdown)
  @Prop({ required: true })
  successMeasures: string;

  // 22. Project Criticality
  @Prop({ enum: Criticality, default: Criticality.MEDIUM })
  criticality: Criticality;

  // 23. Reporting Frequency
  @Prop({ enum: Frequency, default: Frequency.FORTNIGHTLY })
  reportingFrequency: Frequency;

  // 24. Meeting Frequency
  @Prop({ enum: Frequency, default: Frequency.FORTNIGHTLY })
  meetingFrequency: Frequency;

  // 25. Skills Required - tag list.
  @Prop({ type: [String], default: [] })
  skillsRequired: string[];

  // 26. Resource Availability (Markdown)
  @Prop()
  resourceAvailability?: string;

  // 27. Budget Allocation - stored as free text since the source data is descriptive.
  @Prop({ trim: true })
  budgetAllocation?: string;

  // 28. Governance
  @Prop()
  governance?: string;

  // 29. Intellectual Property
  @Prop()
  intellectualProperty?: string;

  // 30. Further Instructions
  @Prop()
  furtherInstructions?: string;

  // 31. Link to Sponsor Video (URL string; format checked at the DTO layer)
  @Prop({ trim: true })
  sponsorVideoUrl?: string;

  // 32. Sponsor Details
  @Prop()
  sponsorDetails?: string;

  // 33. Corresponded Results?
  @Prop({ default: false })
  correspondedResults: boolean;

  // 34. IP Clauses
  @Prop()
  ipClauses?: string;

  // 35. Instructor Notes - writable only by instructor/admin; hidden from students.
  @Prop()
  instructorNotes?: string;

  // Admin rejection rationale; visible only to sponsor (owner) and admins.
  @Prop({ trim: true })
  rejectionComment?: string;

  // Sponsor-submitted withdraw/close requests awaiting admin decision.
  @Prop({ type: [LifecycleRequestSchema], default: [] })
  lifecycleRequests: LifecycleRequest[];

  // ===== Audit fields =====

  // Creator user. Null when the document originates from a guest submission.
  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  // Guest contact details, only populated while the project is in the guest flow.
  @Prop({ type: GuestContactSchema, default: null })
  guestContact: GuestContact | null;

  // Soft-delete timestamp. `null` means not deleted. Read operations filter
  // out documents with deletedAt != null by default; admins can opt in via
  // the `includeDeleted=true` query parameter.
  @Prop({ type: Date, default: null, index: true })
  deletedAt: Date | null;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);

// Indexes for common access patterns.
ProjectSchema.index({ name: 'text', background: 'text', objectives: 'text' });
ProjectSchema.index({ lifecycleStatus: 1, createdAt: -1 });
ProjectSchema.index({ portfolio: 1, degreeType: 1 });
ProjectSchema.index({ createdBy: 1, createdAt: -1 });
