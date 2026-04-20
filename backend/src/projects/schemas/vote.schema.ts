// Preference vote document. A student may cast at most one vote per rank
// (1 = first preference, 2 = second, 3 = third). The unique index on
// {student, rank} enforces this at the database level.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { VOTE_RANKS } from '../projects.constants';

export type VoteDocument = HydratedDocument<Vote>;

@Schema({ timestamps: true, collection: 'project_votes' })
export class Vote {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  student: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Project', required: true, index: true })
  project: Types.ObjectId;

  // 1 = first preference, 2 = second, 3 = third
  @Prop({ required: true, type: Number, enum: VOTE_RANKS })
  rank: number;
}

export const VoteSchema = SchemaFactory.createForClass(Vote);

// At most one vote per (student, rank). Casting a new vote at the same rank
// on a different project replaces the previous one.
VoteSchema.index({ student: 1, rank: 1 }, { unique: true });
// Helps the recompute query that aggregates votes per project.
VoteSchema.index({ project: 1, rank: 1 });
