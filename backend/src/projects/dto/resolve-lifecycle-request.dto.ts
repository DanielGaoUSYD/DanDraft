// Body for POST /api/projects/:id/lifecycle-requests/:requestId/resolve (admin).

import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';

export class ResolveLifecycleRequestDto {
  @IsBoolean()
  approved!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  adminNote?: string;
}
