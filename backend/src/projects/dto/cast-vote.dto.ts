// Body for POST /api/projects/:id/votes - student casts a preference vote.

import { IsIn, IsInt } from 'class-validator';
import { VOTE_RANKS, VoteRank } from '../projects.constants';

export class CastVoteDto {
  @IsInt()
  @IsIn([...VOTE_RANKS])
  rank: VoteRank;
}
