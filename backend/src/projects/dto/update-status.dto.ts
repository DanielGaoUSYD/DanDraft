// Body for PATCH /api/projects/:id/status (admin only).

import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import {
  ProjectLifecycleStatus,
  ReleaseState,
} from '../schemas/project.schema';

export class UpdateLifecycleStatusDto {
  @IsOptional()
  @IsEnum(ProjectLifecycleStatus)
  lifecycleStatus?: ProjectLifecycleStatus;

  @IsOptional()
  @IsEnum(ReleaseState)
  releaseState?: ReleaseState;

  /** Set when moving into `rejected`; omitted fields leave the prior comment unchanged. */
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  rejectionComment?: string;
}
