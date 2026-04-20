import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const proposalStatuses = ['pending', 'approved', 'rejected'] as const;

export type ProposalStatus = (typeof proposalStatuses)[number];
export type ProposalDocument = HydratedDocument<Proposal>;

@Schema({
  collection: 'proposal_waiting',
  versionKey: false,
})
export class Proposal {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true, trim: true })
  contactName: string;

  @Prop({ required: true, trim: true, lowercase: true })
  contactEmail: string;

  @Prop({ trim: true })
  organizationName?: string;

  @Prop({ trim: true })
  expectedBudget?: string;

  @Prop({ trim: true })
  timeline?: string;

  @Prop({ trim: true })
  additionalNotes?: string;

  @Prop({
    required: true,
    enum: proposalStatuses,
    default: 'pending',
  })
  status: ProposalStatus;

  @Prop({ required: true, default: () => new Date() })
  submittedAt: Date;

  @Prop({ type: Date, default: null })
  reviewedAt?: Date | null;

  @Prop({ type: String, trim: true, default: null })
  reviewedBy?: string | null;

  @Prop({ type: String, trim: true, default: null })
  adminNote?: string | null;
}

export const ProposalSchema = SchemaFactory.createForClass(Proposal);
