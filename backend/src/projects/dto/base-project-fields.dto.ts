// Optional fields shared by Create/Update/Guest-Submit DTOs.
// Required fields live on each concrete DTO.

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import {
  Criticality,
  Frequency,
  ProjectStatusLight,
  ReleaseState,
} from '../schemas/project.schema';

export class ProjectOptionalFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  portfolio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  category?: string;

  @IsOptional()
  @IsEnum(Criticality)
  criticality?: Criticality;

  @IsOptional()
  @IsEnum(Frequency)
  reportingFrequency?: Frequency;

  @IsOptional()
  @IsEnum(Frequency)
  meetingFrequency?: Frequency;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  skillsRequired?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  resourceAvailability?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  budgetAllocation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  governance?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  intellectualProperty?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  furtherInstructions?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  sponsorVideoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  sponsorDetails?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  ipClauses?: string;

  @IsOptional()
  @IsBoolean()
  correspondedResults?: boolean;

  @IsOptional()
  @IsBoolean()
  external?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  releaseWave?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  tranches?: string;

  @IsOptional()
  @IsEnum(ReleaseState)
  releaseState?: ReleaseState;

  @IsOptional()
  @IsEnum(ProjectStatusLight)
  status?: ProjectStatusLight;

  @IsOptional()
  @IsBoolean()
  informedSponsor?: boolean;

  @IsOptional()
  @IsBoolean()
  taken?: boolean;

  // Admin-only on create/update; ignored when other roles send it.
  @IsOptional()
  @IsMongoId()
  sponsorId?: string;
}
