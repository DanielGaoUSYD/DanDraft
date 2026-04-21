// Query parameters for GET /api/projects (and reused by export).

import { Transform, Type } from 'class-transformer';
import {
  IsBooleanString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FIELD_LIMITS, LIST_MAX_PAGE_SIZE } from '../projects.constants';
import {
  Criticality,
  DegreeType,
  ProjectLifecycleStatus,
  ReleaseState,
} from '../schemas/project.schema';

// Built from SORTABLE_FIELDS: matches `name` or `-name`, etc.
const SORT_PATTERN = /^-?(createdAt|popularity|projectNo|name)$/;

export class ListProjectsDto {
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SEARCH_MAX)
  search?: string;

  @IsOptional()
  @IsEnum(ProjectLifecycleStatus)
  lifecycleStatus?: ProjectLifecycleStatus;

  // Multi-value lifecycle filter, comma-separated. The service layer splits
  // this into a Mongo $in. For a single value, keep using `lifecycleStatus`.
  @IsOptional()
  @IsString()
  @Matches(/^[a-z_]+(,[a-z_]+)*$/, {
    message: 'lifecycleStatuses must be a comma-separated list of statuses',
  })
  @MaxLength(FIELD_LIMITS.SEARCH_MAX)
  lifecycleStatuses?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SEARCH_MAX)
  portfolio?: string;

  @IsOptional()
  @IsEnum(DegreeType)
  degreeType?: DegreeType;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SEARCH_MAX)
  category?: string;

  @IsOptional()
  @IsEnum(Criticality)
  criticality?: Criticality;

  @IsOptional()
  @IsEnum(ReleaseState)
  releaseState?: ReleaseState;

  @IsOptional()
  @IsBooleanString()
  taken?: string;

  @IsOptional()
  @IsBooleanString()
  external?: string;

  // Returns only projects created by the caller. Useful for sponsor "my projects".
  @IsOptional()
  @IsBooleanString()
  mine?: string;

  // Admin-only filter; ignored when the caller is not admin.
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.ID_STRING_MAX)
  createdById?: string;

  // Filter by sponsor. Non-admins may only pass 'me' or their own id; other
  // values are silently ignored. Admins may pass any sponsor id or 'me'.
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.ID_STRING_MAX)
  sponsorId?: string;

  // Exclude projects owned by a given sponsor (e.g. "other sponsors'
  // proposals"). Same security policy as `sponsorId`: non-admins may only
  // use 'me' or their own id; other values are ignored.
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.ID_STRING_MAX)
  excludeSponsorId?: string;

  // Admin-only: explicitly include soft-deleted projects. The list endpoint
  // otherwise filters out any document with deletedAt != null.
  @IsOptional()
  @IsBooleanString()
  includeDeleted?: string;

  // Admin or sponsor (own listings): include `closed` rows; default excludes them.
  @IsOptional()
  @IsBooleanString()
  includeClosed?: string;

  // Admin-only: union of operational queues (inbox-style filter).
  @IsOptional()
  @IsBooleanString()
  needsAction?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(LIST_MAX_PAGE_SIZE)
  pageSize?: number;

  @IsOptional()
  @Matches(SORT_PATTERN)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  sort?: string;
}
