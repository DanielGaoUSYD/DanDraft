// Input DTO for the "edit my own profile" self-service endpoint.
// Every field is optional; only supplied fields are updated (PATCH semantics).
// Strict whitelist: role / status and system-managed fields (wam,
// attendance*, sponsorNo, ...) are intentionally NOT exposed here. Any
// admin-only mutation must go through /users/:id instead.

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  DeliveryMode,
  Gender,
  ModeOfAttendance,
} from '../schemas/user.schema';

// Fields a student may edit on themselves. Everything else
// (team / class / deliveryMode / wam / attendance*) is admin-managed.
export class StudentProfileSelfUpdateDto {
  // No self-editable student fields yet; the empty class is kept for future
  // expansion. class-validator treats an empty object as valid.
}

export class SponsorProfileSelfUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  phoneContact?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  corporateLogo?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  projectBrief?: string;

  @IsOptional()
  @IsBoolean()
  takenExitSurvey?: boolean;
}

export class InstructorProfileSelfUpdateDto {
  // No self-editable instructor fields yet; team / breakoutRoom are admin-managed.
}

export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  preferredName?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @ValidateNested()
  @Type(() => StudentProfileSelfUpdateDto)
  studentProfile?: StudentProfileSelfUpdateDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SponsorProfileSelfUpdateDto)
  sponsorProfile?: SponsorProfileSelfUpdateDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => InstructorProfileSelfUpdateDto)
  instructorProfile?: InstructorProfileSelfUpdateDto;
}

// ===== Admin-facing update: wider field set, but email / passwordHash remain off-limits =====

export class StudentProfileAdminUpdateDto extends StudentProfileSelfUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  unikey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  class?: string;

  @IsOptional()
  @IsEnum(DeliveryMode)
  deliveryMode?: DeliveryMode;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  wam?: number;

  @IsOptional()
  @IsEnum(ModeOfAttendance)
  modeOfAttendance?: ModeOfAttendance;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  team?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  matchmakingSurvey?: string;
}

export class SponsorProfileAdminUpdateDto extends SponsorProfileSelfUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  programsSupported?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tranches?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  receivedVideo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  sponsorCategory?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  messageToSponsor?: string;

  @IsOptional()
  lastContact?: string; // ISO date string; the service layer coerces via new Date(...).

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class InstructorProfileAdminUpdateDto extends InstructorProfileSelfUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  team?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  breakoutRoom?: string;
}
