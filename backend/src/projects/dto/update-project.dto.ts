// Body for PATCH /api/projects/:id - all fields optional.
// instructorNotes is allowed in the DTO but the service will reject the field
// when the caller is not instructor or admin.

import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { FIELD_LIMITS } from '../projects.constants';
import { DegreeType } from '../schemas/project.schema';
import { ProjectOptionalFieldsDto } from './base-project-fields.dto';

export class UpdateProjectDto extends ProjectOptionalFieldsDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(FIELD_LIMITS.SHORT_TEXT_MAX)
  name?: string;

  @IsOptional()
  @IsEnum(DegreeType)
  degreeType?: DegreeType;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  background?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  objectives?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  successMeasures?: string;

  @IsOptional()
  @IsString()
  @MaxLength(FIELD_LIMITS.RICH_TEXT_MAX)
  instructorNotes?: string;
}
