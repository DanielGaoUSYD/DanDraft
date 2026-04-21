// Body for POST /api/projects/:id/lifecycle-requests (sponsor owner).

import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import { LifecycleRequestKind } from '../schemas/project.schema';

export class CreateLifecycleRequestDto {
  @IsEnum(LifecycleRequestKind)
  kind!: LifecycleRequestKind;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  sponsorNote?: string;
}
