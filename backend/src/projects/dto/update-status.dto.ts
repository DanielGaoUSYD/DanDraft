// Body for PATCH /api/projects/:id/status (admin only).

import { IsEnum, IsOptional } from 'class-validator';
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
}
